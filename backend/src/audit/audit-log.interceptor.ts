import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PrismaService } from '../prisma/prisma.service';

interface AuditRequest {
  user?: {
    id: string;
    isAdmin: boolean;
  };
  method: string;
  url: string;
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
  body: Record<string, any>;
}

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<AuditRequest>();
    const user = request.user;
    const method = request.method;
    const url = request.url;

    // Log write operations executed by authenticated admins
    const isWrite = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(method);
    const isAdmin = !!(user && user.isAdmin);

    return next.handle().pipe(
      tap(() => {
        if (isAdmin && isWrite && user) {
          const adminId = user.id;
          const action = `${method} ${url}`;
          const rawIp =
            request.ip || request.headers['x-forwarded-for'] || '127.0.0.1';
          const ipAddress = Array.isArray(rawIp)
            ? rawIp[0]
            : typeof rawIp === 'string'
              ? rawIp
              : '127.0.0.1';

          const bodyCopy = { ...request.body };
          if (bodyCopy.password) {
            bodyCopy.password = '[REDACTED]';
          }
          const details = JSON.stringify(bodyCopy);

          this.prisma.auditLog
            .create({
              data: {
                adminId,
                action,
                details,
                ipAddress,
              },
            })
            .catch((err) => {
              console.error('Failed to save audit log:', err);
            });
        }
      }),
    );
  }
}
