import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';

interface RequestWithUser {
  user?: { isAdmin?: boolean };
}

// Confirms the authenticated principal is an Admin account (any role),
// not a regular donor/volunteer User. JwtAuthGuard alone only proves the
// JWT is valid for *someone* - it doesn't distinguish User from Admin.
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    return request.user?.isAdmin === true;
  }
}
