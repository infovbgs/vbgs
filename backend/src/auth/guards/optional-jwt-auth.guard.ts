import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Same JWT validation as JwtAuthGuard, but never blocks the request when no
// token (or an invalid one) is present - req.user is just left undefined.
// Used on endpoints that work for guests and logged-in users alike (e.g.
// donations), where we want to attribute the action to req.user when
// present without ever trusting a client-supplied user id in the body.
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = unknown>(err: unknown, user: TUser): TUser {
    return user;
  }
}
