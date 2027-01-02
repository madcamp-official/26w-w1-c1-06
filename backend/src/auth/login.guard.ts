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

type RequestWithUser = Request & { user: CurrentUser | null };

const getRequest = (context: ExecutionContext) =>
  context.switchToHttp().getRequest<RequestWithUser>();

// 누구나 쓸 수 있지만, 로그인했는지에 따라 답이 달라지는 API에 붙입니다.
@Injectable()
export class OptionalLoginGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = getRequest(context);
    req.user = await this.authService.findUser(req.cookies[SESSION_COOKIE]);
    return true;
  }
}

// 로그인한 사람만 쓸 수 있는 API에 붙입니다. 예: @UseGuards(LoginGuard)
@Injectable()
export class LoginGuard extends OptionalLoginGuard {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    if (!getRequest(context).user) throw new ApiError('LOGIN_REQUIRED');
    return true;
  }
}

// LoginGuard가 찾은 사용자의 id를 꺼냅니다. 예: create(@UserId() userId: number)
export const UserId = createParamDecorator(
  (_: unknown, context: ExecutionContext) => getRequest(context).user!.id,
);

// OptionalLoginGuard가 찾은 사용자의 id를 꺼냅니다. 로그인하지 않았으면 null입니다.
export const ViewerId = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    getRequest(context).user?.id ?? null,
);
