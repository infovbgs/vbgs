import {
  Controller,
  Post,
  Patch,
  Body,
  Get,
  UseGuards,
  ForbiddenException,
  Ip,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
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
  RefreshTokenDto,
} from './dto/auth.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';

// Credential-guessing / spam surface: much stricter than the app-wide
// default so a scripted brute-force run gets throttled fast, per IP.
const AUTH_ABUSE_THROTTLE = { default: { limit: 10, ttl: 60000 } };

interface AuthUser {
  id: string;
  isAdmin: boolean;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Throttle(AUTH_ABUSE_THROTTLE)
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @Throttle(AUTH_ABUSE_THROTTLE)
  async login(@Ip() ip: string, @Body() loginDto: LoginDto) {
    return this.authService.login(loginDto, ip);
  }

  @Post('google')
  @Throttle(AUTH_ABUSE_THROTTLE)
  async googleLogin(@Body() googleLoginDto: GoogleLoginDto) {
    return this.authService.googleLogin(googleLoginDto);
  }

  @Post('refresh')
  @Throttle(AUTH_ABUSE_THROTTLE)
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshAccessToken(dto.refreshToken);
  }

  @Post('logout')
  @Throttle(AUTH_ABUSE_THROTTLE)
  async logout(@Body() dto: RefreshTokenDto) {
    return this.authService.logout(dto.refreshToken);
  }

  @Post('otp/request')
  @Throttle(AUTH_ABUSE_THROTTLE)
  requestOtp(@Body() requestOtpDto: RequestOtpDto) {
    return this.authService.requestOtp(requestOtpDto);
  }

  @Post('otp/verify')
  @Throttle(AUTH_ABUSE_THROTTLE)
  async verifyOtp(@Body() verifyOtpDto: VerifyOtpDto) {
    return this.authService.verifyOtp(verifyOtpDto);
  }

  @Post('forgot-password/request')
  @Throttle(AUTH_ABUSE_THROTTLE)
  async requestForgotPassword(@Body() dto: ForgotPasswordRequestDto) {
    return this.authService.requestForgotPassword(dto);
  }

  @Post('forgot-password/verify')
  @Throttle(AUTH_ABUSE_THROTTLE)
  verifyForgotPassword(@Body() dto: ForgotPasswordVerifyDto) {
    return this.authService.verifyForgotPassword(dto);
  }

  @Post('forgot-password/reset')
  @Throttle(AUTH_ABUSE_THROTTLE)
  async resetForgotPassword(@Body() dto: ForgotPasswordResetDto) {
    return this.authService.resetForgotPassword(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getProfile(@CurrentUser() user: unknown) {
    return user;
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  async updateProfile(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateProfileDto,
  ) {
    if (user.isAdmin) {
      throw new ForbiddenException('Admin profiles are managed separately');
    }
    return this.authService.updateProfile(user.id, dto);
  }

  @Patch('me/password')
  @UseGuards(JwtAuthGuard)
  @Throttle(AUTH_ABUSE_THROTTLE)
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
  ) {
    if (user.isAdmin) {
      throw new ForbiddenException('Admin profiles are managed separately');
    }
    return this.authService.changePassword(user.id, dto);
  }

  @Patch('admin/me')
  @UseGuards(JwtAuthGuard)
  async updateAdminProfile(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateAdminProfileDto,
  ) {
    if (!user.isAdmin) {
      throw new ForbiddenException('Only admin accounts can use this endpoint');
    }
    return this.authService.updateAdminProfile(user.id, dto);
  }

  @Patch('admin/me/password')
  @UseGuards(JwtAuthGuard)
  @Throttle(AUTH_ABUSE_THROTTLE)
  async changeAdminPassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
  ) {
    if (!user.isAdmin) {
      throw new ForbiddenException('Only admin accounts can use this endpoint');
    }
    return this.authService.changeAdminPassword(user.id, dto);
  }
}
