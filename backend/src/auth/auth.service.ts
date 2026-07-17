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

  requestOtp(requestOtpDto: RequestOtpDto) {
    const { email } = requestOtpDto;

    // In production, send email via SMTP/Brevo/Resend
    const code = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digit OTP
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 min expiry

    this.otpStore.set(email, { code, expiresAt });

    // Log for local development
    console.log(`[OTP Verification] Generated code ${code} for ${email}`);

    return {
      success: true,
      message:
        'OTP sent to your email successfully (check logs in development)',
    };
  }

  async verifyOtp(verifyOtpDto: VerifyOtpDto) {
    const { email, code } = verifyOtpDto;
    const record = this.otpStore.get(email);

    if (!record) {
      throw new BadRequestException('No OTP request found for this email');
    }

    if (record.expiresAt < new Date()) {
      this.otpStore.delete(email);
      throw new BadRequestException('OTP has expired');
    }

    if (record.code !== code) {
      throw new BadRequestException('Invalid OTP code');
    }

    // OTP is valid, remove it
    this.otpStore.delete(email);

    // Get or create user
    let user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          name: email.split('@')[0],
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
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #dad8cc; border-radius: 12px; background-color: #ffffff;">
        <h2 style="color: #16213d; font-family: serif;">Reset Your Password</h2>
        <p style="color: #1f2320; line-height: 1.6;">You requested to reset your password. Use the following 4-digit verification code to complete the verification step:</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 4px; color: #0f4c42; padding: 15px; background-color: #f5f6f1; border-radius: 8px; text-align: center; margin: 20px 0; font-family: monospace;">
          ${code}
        </div>
        <p style="font-size: 12px; color: #565c56; line-height: 1.6;">This verification code is valid for 10 minutes. If you did not make this request, please ignore this email.</p>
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

    return { success: true, message: 'Password reset successfully.' };
  }
}
