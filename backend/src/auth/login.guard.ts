import {
  createParamDecorator,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiError } from '../common/api-error.js';
import { AuthService, type CurrentUser } from './auth.service.js';
import { SESSION_COOKIE } from './session-cookie.js';

type RequestWithUser = Request & { user: CurrentUser };

// 로그인한 사람만 쓸 수 있는 API에 붙입니다. 예: @UseGuards(LoginGuard)
@Injectable()
export class LoginGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const user = await this.authService.findUser(req.cookies[SESSION_COOKIE]);
    if (!user) throw new ApiError('LOGIN_REQUIRED');
    req.user = user;
    return true;
  }
}

// LoginGuard가 찾은 사용자의 id를 꺼냅니다. 예: create(@UserId() userId: number)
export const UserId = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<RequestWithUser>().user.id,
);
