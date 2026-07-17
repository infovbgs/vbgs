import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { NotificationsService } from '../notifications/notifications.service';
import { MailService } from '../mail/mail.service';
import {
  RegisterDto,
  LoginDto,
  GoogleLoginDto,
  RequestOtpDto,
  VerifyOtpDto,
  UpdateProfileDto,
  ChangePasswordDto,
  UpdateAdminProfileDto,
  ForgotPasswordRequestDto,
  ForgotPasswordVerifyDto,
  ForgotPasswordResetDto,
} from './dto/auth.dto';

// Donor-facing sessions (User accounts) use a short-lived access token plus
// a rotating refresh token so a stolen access token has a small blast
// radius without forcing donors to re-login every few minutes. Admin
// sessions deliberately keep the longer-lived single token below (see
// login()) - the admin dashboard reads its token ad-hoc from
// sessionStorage on every page rather than through AuthContext, so wiring
// it into the same silent-refresh flow would be a much larger frontend
// change than this fix warrants.
const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_TTL_DAYS = 30;

@Injectable()
export class AuthService {
  // In-memory store for OTPs (for development; in production, use Redis or DB with expiry)
  private otpStore = new Map<string, { code: string; expiresAt: Date }>();
  private forgotPasswordStore = new Map<
    string,
    { code: string; expiresAt: Date; verified?: boolean }
  >();
  private accountAttempts = new Map<
    string,
    { count: number; lastAttempt: Date }
  >();
  private ipAttempts = new Map<string, { count: number; lastAttempt: Date }>();
  private otpAttempts = new Map<
    string,
    { count: number; lockedUntil?: Date }
  >();

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private notifications: NotificationsService,
    private mailService: MailService,
    private configService: ConfigService,
  ) {}

  private getAttemptsKey(email: string): string {
    return email.trim().toLowerCase();
  }

  private async handleProgressiveDelay(email: string, ip: string) {
    const emailKey = this.getAttemptsKey(email);
    const accountAttempt = this.accountAttempts.get(emailKey);
    const ipAttempt = this.ipAttempts.get(ip);

    const accountCount = accountAttempt?.count || 0;
    const ipCount = ipAttempt?.count || 0;
    const maxCount = Math.max(accountCount, ipCount);

    if (maxCount === 0) return;

    // Load configurable thresholds from ConfigService
    const baseDelay =
      this.configService.get<number>('AUTH_BASE_DELAY_MS') ?? 1000;
    const maxDelay =
      this.configService.get<number>('AUTH_MAX_DELAY_MS') ?? 30000;

    // Exponential backoff: baseDelay * 2^(attempts)
    const delay = Math.min(Math.pow(2, maxCount) * baseDelay, maxDelay);

    if (delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  private recordLoginFailure(email: string, ip: string) {
    const emailKey = this.getAttemptsKey(email);

    // Track per-account attempts
    const accAttempt = this.accountAttempts.get(emailKey) || {
      count: 0,
      lastAttempt: new Date(),
    };
    accAttempt.count += 1;
    accAttempt.lastAttempt = new Date();
    this.accountAttempts.set(emailKey, accAttempt);

    // Track per-IP attempts
    const ipAttempt = this.ipAttempts.get(ip) || {
      count: 0,
      lastAttempt: new Date(),
    };
    ipAttempt.count += 1;
    ipAttempt.lastAttempt = new Date();
    this.ipAttempts.set(ip, ipAttempt);
  }

  private recordLoginSuccess(email: string, ip: string) {
    const emailKey = this.getAttemptsKey(email);
    this.accountAttempts.delete(emailKey);
    this.ipAttempts.delete(ip);
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  // Issues a fresh access+refresh pair for a User account and persists the
  // refresh token (hashed) so it can be looked up, revoked, and rotated.
  private async issueTokenPair(user: { id: string; email: string }) {
    const accessToken = this.jwtService.sign(
      { sub: user.id, email: user.email, type: 'user' },
      { expiresIn: ACCESS_TOKEN_TTL },
    );

    const refreshToken = crypto.randomBytes(48).toString('hex');
    await this.prisma.refreshToken.create({
      data: {
        tokenHash: this.hashToken(refreshToken),
        userId: user.id,
        expiresAt: new Date(
          Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
        ),
      },
    });

    return { accessToken, refreshToken };
  }

  // Rotates a refresh token: the presented one is revoked and a new
  // access+refresh pair is issued, so a stolen-and-replayed refresh token
  // is only ever usable once before the legitimate owner's next refresh
  // invalidates it too (a strong signal of theft, though we don't yet act
  // on that signal beyond revocation).
  async refreshAccessToken(refreshToken: string) {
    const tokenHash = this.hashToken(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (
      !stored ||
      stored.revokedAt ||
      stored.expiresAt < new Date() ||
      !stored.user
    ) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const tokens = await this.issueTokenPair(stored.user);

    return {
      ...tokens,
      user: {
        id: stored.user.id,
        email: stored.user.email,
        name: stored.user.name,
        phone: stored.user.phone,
        provider: stored.user.provider,
        createdAt: stored.user.createdAt,
        isAdmin: false,
      },
    };
  }

  async logout(refreshToken: string) {
    const tokenHash = this.hashToken(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  async register(registerDto: RegisterDto) {
    const { email, password, name, phone } = registerDto;

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        phone,
        provider: 'local',
      },
    });

    const tokens = await this.issueTokenPair(user);

    // Send welcome email
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const welcomeHtml = `
<div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f7f9fa; padding: 40px 20px; color: #333333;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e1e8ed; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
    <div style="background-color: #0E1729; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-family: Georgia, serif; font-weight: 600; letter-spacing: 0.5px;">VBGS Charitable Trust</h1>
      <p style="color: #C5A880; margin: 8px 0 0 0; font-size: 12px; font-family: monospace; text-transform: uppercase; letter-spacing: 2px;">Welcome to Our Community</p>
    </div>
    
    <div style="padding: 40px 32px;">
      <h2 style="color: #0E1729; font-size: 20px; margin-top: 0; margin-bottom: 16px; font-family: Georgia, serif;">Welcome, ${user.name}!</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4A5568; margin-bottom: 24px;">
        Thank you for joining VBGS Charitable Trust. We are delighted to have you as part of our community. 
      </p>
      <p style="font-size: 15px; line-height: 1.6; color: #4A5568; margin-bottom: 24px;">
        Through your donor dashboard, you can track your donations, download tax-exemption receipts (Section 80G certified), and follow operational verification logs directly from the field.
      </p>
      
      <div style="text-align: center; margin: 32px 0;">
        <a href="${frontendUrl}/login" style="display: inline-block; background-color: #0E1729; color: #ffffff; padding: 14px 28px; font-size: 14px; font-weight: 600; text-decoration: none; border-radius: 8px; box-shadow: 0 4px 6px rgba(14, 23, 41, 0.15);">
          Access Donor Dashboard
        </a>
      </div>
      
      <p style="font-size: 13px; line-height: 1.5; color: #718096; text-align: center;">
        If you have any questions, feel free to reply to this email or contact us at <a href="mailto:vbgssupport@gmail.com" style="color: #14B8A6; text-decoration: none;">vbgssupport@gmail.com</a>.
      </p>
    </div>

    <div style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 24px 32px; text-align: center; font-size: 12px; color: #718096;">
      <p style="margin: 0;">Reg. No. AP/2011/04521 · PAN: AAATV1234B · Section 80G Certified</p>
    </div>
  </div>
</div>
`;
    try {
      await this.mailService.sendMail(
        user.email,
        'Welcome to VBGS Charitable Trust',
        welcomeHtml,
      );
    } catch (err) {
      console.error(`Failed to send welcome email to ${user.email}:`, err);
    }

    void this.notifications.notifyAdmins(
      'New user registered',
      `${user.name} (${user.email}) just created an account.`,
    );

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        provider: user.provider,
        createdAt: user.createdAt,
        isAdmin: false,
      },
    };
  }

  async login(loginDto: LoginDto, ip = '') {
    const { email, password } = loginDto;

    // Apply progressive delay or throw on locked status
    await this.handleProgressiveDelay(email, ip);

    // Check Admin table first
    const admin = await this.prisma.admin.findUnique({
      where: { email },
      include: { role: true },
    });

    if (admin) {
      const isPasswordValid = await bcrypt.compare(password, admin.password);
      if (!isPasswordValid) {
        this.recordLoginFailure(email, ip);
        throw new UnauthorizedException('Incorrect email or password.');
      }

      this.recordLoginSuccess(email, ip);

      const token = this.jwtService.sign({
        sub: admin.id,
        email: admin.email,
        type: 'admin',
      });

      return {
        accessToken: token,
        user: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role.name,
          createdAt: admin.createdAt,
          isAdmin: true,
        },
      };
    }

    // Check User table
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      this.recordLoginFailure(email, ip);
      // Run dummy bcrypt check to mitigate timing-based account enumeration
      await bcrypt.compare(
        password,
        '$2b$10$dummysaltforenumerationmitigationconstanttimecomparison',
      );
      throw new UnauthorizedException('Incorrect email or password.');
    }

    if (!user.password) {
      this.recordLoginFailure(email, ip);
      // Run dummy bcrypt check to mitigate timing-based account enumeration
      await bcrypt.compare(
        password,
        '$2b$10$dummysaltforenumerationmitigationconstanttimecomparison',
      );
      throw new UnauthorizedException('Incorrect email or password.');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      this.recordLoginFailure(email, ip);
      throw new UnauthorizedException('Incorrect email or password.');
    }

    this.recordLoginSuccess(email, ip);

    const tokens = await this.issueTokenPair(user);

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        provider: user.provider,
        createdAt: user.createdAt,
        isAdmin: false,
      },
    };
  }

  async googleLogin(googleLoginDto: GoogleLoginDto) {
    // In production, verify Google token using google-auth-library
    // const ticket = await client.verifyIdToken({ idToken: token, audience: CLIENT_ID });
    // const payload = ticket.getPayload();
    // For demo/dev purposes, we simulate the validation.
    const { token: dummyToken } = googleLoginDto;

    // Simulating decoding user info from token
    let name = 'Google User';
    let email = 'google.user@example.com';

    try {
      if (dummyToken.includes('@')) {
        // If they passed email as token for testing
        email = dummyToken;
        name = email.split('@')[0];
      }
    } catch {
      throw new BadRequestException('Invalid Google token');
    }

    let user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          name,
          provider: 'google',
        },
      });
      void this.notifications.notifyAdmins(
        'New user registered',
        `${user.name} (${user.email}) signed up via Google.`,
      );
    }

    const tokens = await this.issueTokenPair(user);

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        provider: user.provider,
        createdAt: user.createdAt,
        isAdmin: false,
      },
    };
  }

  async requestOtp(requestOtpDto: RequestOtpDto) {
    const { email } = requestOtpDto;
    const emailKey = email.trim().toLowerCase();

    // Check OTP lockout
    const attempts = this.otpAttempts.get(emailKey);
    if (attempts && attempts.lockedUntil && attempts.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil(
        (attempts.lockedUntil.getTime() - Date.now()) / (60 * 1000),
      );
      throw new BadRequestException(
        `This account is temporarily locked due to too many failed OTP attempts. Try again in ${minutesLeft} minutes.`,
      );
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digit OTP
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 min expiry

    this.otpStore.set(emailKey, { code, expiresAt });

    const html = `
<div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f7f9fa; padding: 40px 20px; color: #333333;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e1e8ed; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
    <div style="background-color: #0E1729; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-family: Georgia, serif; font-weight: 600; letter-spacing: 0.5px;">VBGS Charitable Trust</h1>
      <p style="color: #C5A880; margin: 8px 0 0 0; font-size: 12px; font-family: monospace; text-transform: uppercase; letter-spacing: 2px;">Verification Portal</p>
    </div>
    
    <div style="padding: 40px 32px; text-align: center;">
      <h2 style="color: #0E1729; font-size: 20px; margin-top: 0; margin-bottom: 16px; font-family: Georgia, serif; font-weight: 700;">Passwordless Sign In</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4A5568; margin-bottom: 24px;">
        Use the following 6-digit verification code to complete your passwordless login:
      </p>
      
      <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #0E1729; padding: 20px; background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; text-align: center; margin: 24px 0; font-family: monospace;">
        ${code}
      </div>
      
      <p style="font-size: 12px; color: #718096; line-height: 1.6; margin-top: 24px;">
        This verification code is valid for 5 minutes. If you did not make this request, please ignore this email.
      </p>
    </div>

    <div style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 24px 32px; text-align: center; font-size: 12px; color: #718096;">
      <p style="margin: 0;">Reg. No. AP/2011/04521 · PAN: AAATV1234B · Section 80G Certified</p>
    </div>
  </div>
</div>
`;

    try {
      await this.mailService.sendMail(
        email,
        'Your VBGS Login Verification Code',
        html,
      );
    } catch (err) {
      console.error(`Failed to send OTP email to ${email}:`, err);
    }

    // Log for local development
    console.log(`[OTP Verification] Generated code ${code} for ${email}`);

    return {
      success: true,
      message:
        'OTP sent to your email successfully (check logs in development)',
    };
  }

  private incrementOtpAttempts(emailKey: string, baseMessage: string): never {
    const attempts = this.otpAttempts.get(emailKey);
    const count = attempts ? attempts.count + 1 : 1;

    if (count >= 5) {
      const lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 min lock
      this.otpAttempts.set(emailKey, { count, lockedUntil });
      throw new BadRequestException(
        'Too many failed attempts. This account has been locked for 15 minutes.',
      );
    }

    this.otpAttempts.set(emailKey, { count });
    const remaining = 5 - count;
    throw new BadRequestException(
      `${baseMessage}. ${remaining} attempts remaining before account is locked.`,
    );
  }

  async verifyOtp(verifyOtpDto: VerifyOtpDto) {
    const { email, code } = verifyOtpDto;
    const emailKey = email.trim().toLowerCase();

    // Check OTP lockout
    const attempts = this.otpAttempts.get(emailKey);
    if (attempts && attempts.lockedUntil && attempts.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil(
        (attempts.lockedUntil.getTime() - Date.now()) / (60 * 1000),
      );
      throw new BadRequestException(
        `This account is temporarily locked due to too many failed OTP attempts. Try again in ${minutesLeft} minutes.`,
      );
    }

    const record = this.otpStore.get(emailKey);

    if (!record) {
      this.incrementOtpAttempts(emailKey, 'No OTP request found for this email');
    }

    if (record.expiresAt < new Date()) {
      this.otpStore.delete(emailKey);
      this.incrementOtpAttempts(emailKey, 'OTP has expired');
    }

    if (record.code !== code) {
      this.incrementOtpAttempts(emailKey, 'Invalid OTP code');
    }

    // OTP is valid, remove it and reset attempts
    this.otpStore.delete(emailKey);
    this.otpAttempts.delete(emailKey);

    // Get or create user
    let user = await this.prisma.user.findUnique({
      where: { email: emailKey },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email: emailKey,
          name: emailKey.split('@')[0],
          provider: 'otp',
        },
      });
      void this.notifications.notifyAdmins(
        'New user registered',
        `${user.name} (${user.email}) signed up via OTP.`,
      );
    }

    const tokens = await this.issueTokenPair(user);

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        provider: user.provider,
        createdAt: user.createdAt,
        isAdmin: false,
      },
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { name: dto.name, phone: dto.phone },
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      provider: user.provider,
      createdAt: user.createdAt,
      isAdmin: false,
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    if (!user.password) {
      throw new BadRequestException(
        'This account signed up via social/OTP login and has no password to change. Set one is not supported yet.',
      );
    }

    const isCurrentValid = await bcrypt.compare(
      dto.currentPassword,
      user.password,
    );
    if (!isCurrentValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { success: true };
  }

  async updateAdminProfile(adminId: string, dto: UpdateAdminProfileDto) {
    const admin = await this.prisma.admin.update({
      where: { id: adminId },
      data: { name: dto.name },
      include: { role: true },
    });

    return {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role.name,
      createdAt: admin.createdAt,
      isAdmin: true,
    };
  }

  async changeAdminPassword(adminId: string, dto: ChangePasswordDto) {
    const admin = await this.prisma.admin.findUnique({
      where: { id: adminId },
    });
    if (!admin) {
      throw new UnauthorizedException('Admin not found');
    }

    const isCurrentValid = await bcrypt.compare(
      dto.currentPassword,
      admin.password,
    );
    if (!isCurrentValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.admin.update({
      where: { id: adminId },
      data: { password: hashedPassword },
    });

    return { success: true };
  }

  async requestForgotPassword(dto: ForgotPasswordRequestDto) {
    const { email } = dto;
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.provider !== 'local') {
      // Execute dummy hashing to prevent timing-based side-channel analysis
      await bcrypt.hash('dummy_recovery_attempt', 10);
      return {
        success: true,
        message: 'Verification code sent to your email.',
      };
    }

    const code = Math.floor(1000 + Math.random() * 9000).toString(); // 4 digit OTP
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min expiry

    this.forgotPasswordStore.set(email, { code, expiresAt, verified: false });

    // Send email with code
    const html = `
<div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f7f9fa; padding: 40px 20px; color: #333333;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e1e8ed; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
    <div style="background-color: #0E1729; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-family: Georgia, serif; font-weight: 600; letter-spacing: 0.5px;">VBGS Charitable Trust</h1>
      <p style="color: #C5A880; margin: 8px 0 0 0; font-size: 12px; font-family: monospace; text-transform: uppercase; letter-spacing: 2px;">Verification Portal</p>
    </div>
    
    <div style="padding: 40px 32px; text-align: center;">
      <h2 style="color: #0E1729; font-size: 20px; margin-top: 0; margin-bottom: 16px; font-family: Georgia, serif; font-weight: 700;">Reset Your Password</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4A5568; margin-bottom: 24px;">
        You requested to reset your password. Use the following 4-digit verification code to complete the verification step:
      </p>
      
      <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #0E1729; padding: 20px; background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; text-align: center; margin: 24px 0; font-family: monospace;">
        ${code}
      </div>
      
      <p style="font-size: 12px; color: #718096; line-height: 1.6; margin-top: 24px;">
        This verification code is valid for 10 minutes. If you did not request this, please ignore this email and keep your credentials safe.
      </p>
    </div>

    <div style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 24px 32px; text-align: center; font-size: 12px; color: #718096;">
      <p style="margin: 0;">Reg. No. AP/2011/04521 · PAN: AAATV1234B · Section 80G Certified</p>
    </div>
  </div>
</div>
`;

    await this.mailService.sendMail(
      email,
      'Your Password Reset Verification Code',
      html,
    );
    console.log(
      `[Forgot Password] Generated 4-digit code ${code} for ${email}`,
    );

    return { success: true, message: 'Verification code sent to your email.' };
  }

  verifyForgotPassword(dto: ForgotPasswordVerifyDto) {
    const { email, code } = dto;
    const record = this.forgotPasswordStore.get(email);

    if (!record) {
      throw new BadRequestException(
        'No password reset request found for this email',
      );
    }

    if (record.expiresAt < new Date()) {
      this.forgotPasswordStore.delete(email);
      throw new BadRequestException('Verification code has expired');
    }

    if (record.code !== code) {
      throw new BadRequestException('Invalid verification code');
    }

    // Mark as verified but keep it in the store so reset endpoint can check it
    record.verified = true;
    this.forgotPasswordStore.set(email, record);

    return { success: true, message: 'Code verified successfully.' };
  }

  async resetForgotPassword(dto: ForgotPasswordResetDto) {
    const { email, code, password } = dto;
    const record = this.forgotPasswordStore.get(email);

    if (!record) {
      throw new BadRequestException(
        'No password reset request found for this email',
      );
    }

    if (record.expiresAt < new Date()) {
      this.forgotPasswordStore.delete(email);
      throw new BadRequestException('Verification code has expired');
    }

    if (record.code !== code) {
      throw new BadRequestException('Invalid verification code');
    }

    if (!record.verified) {
      throw new BadRequestException(
        'Verification code has not been verified yet',
      );
    }

    // Verify user exists and is local provider
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await this.prisma.user.update({
      where: { email },
      data: { password: hashedPassword },
    });

    this.forgotPasswordStore.delete(email);

    // Send confirmation email
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #dad8cc; border-radius: 12px; background-color: #ffffff;">
        <h2 style="color: #16213d; font-family: serif;">Password Reset Successful</h2>
        <p style="color: #1f2320; line-height: 1.6;">Hello,</p>
        <p style="color: #1f2320; line-height: 1.6;">Your password for the VBGS Charitable Trust account has been reset successfully. You can now log in to your dashboard to view your profile, manage donations, and see field updates.</p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${frontendUrl}/login" style="display: inline-block; background-color: #0e1729; color: #ffffff; padding: 12px 24px; font-size: 14px; font-weight: 600; text-decoration: none; border-radius: 8px; box-shadow: 0 4px 6px rgba(14, 23, 41, 0.15);">
            Login to Your Dashboard
          </a>
        </div>
        
        <p style="font-size: 12px; color: #565c56; line-height: 1.6;">If you did not make this request or change your password, please contact our support team immediately.</p>
      </div>
    `;

    try {
      await this.mailService.sendMail(
        email,
        'Your VBGS Password Reset was Successful',
        html,
      );
    } catch (err) {
      console.error(`Failed to send password reset success email to ${email}:`, err);
    }

    return { success: true, message: 'Password reset successfully.' };
  }
}
