import { randomUUID } from 'node:crypto';
import {
  Controller,
  Get,
  HttpCode,
  Logger,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiFoundResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { CookieOptions, Request, Response } from 'express';
import { MeDto } from './auth.dto.js';
import { AuthService } from './auth.service.js';
import { GoogleService } from './google.service.js';
import { SESSION_COOKIE } from './session-cookie.js';

const STATE_COOKIE = 'oauth_state';
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

@ApiTags('로그인')
@Controller()
export class AuthController {
  private readonly logger = new Logger(AuthController.name);
  private readonly frontendUrl: string;
  private readonly cookieOptions: CookieOptions;

  constructor(
    private readonly authService: AuthService,
    private readonly googleService: GoogleService,
    config: ConfigService,
  ) {
    this.frontendUrl = config.getOrThrow<string>('FRONTEND_URL');
    this.cookieOptions = {
      httpOnly: true, // 브라우저의 자바스크립트가 읽지 못하게 합니다.
      sameSite: 'lax', // 다른 사이트가 몰래 보내는 요청에는 쿠키가 붙지 않습니다.
      secure: this.frontendUrl.startsWith('https'), // 배포하면 HTTPS로만 보냅니다.
    };
  }

  // GET /api/auth/google: 구글 로그인 화면으로 보냅니다.
  @Get('auth/google')
  @ApiOperation({
    summary: '구글 로그인 시작',
    description:
      '화면 이동으로 여는 주소라 Execute로는 되지 않습니다. [여기를 눌러](/api/auth/google) 로그인하세요.',
  })
  @ApiFoundResponse({ description: '구글 로그인 화면으로 이동' })
  start(@Res() res: Response) {
    // 돌아왔을 때 같은 브라우저가 시작한 로그인인지 확인할 값입니다.
    const state = randomUUID();
    const url = this.googleService.getLoginUrl(state);
    res.cookie(STATE_COOKIE, state, {
      ...this.cookieOptions,
      maxAge: 10 * MINUTE,
    });
    res.redirect(url);
  }

  // GET /api/auth/google/callback: 구글이 로그인 결과를 들고 돌려보내는 주소입니다.
  @Get('auth/google/callback')
  @ApiOperation({
    summary: '구글이 돌려보내는 주소',
    description:
      '구글이 부릅니다. 처음 온 사람이면 계정을 만들고 로그인 쿠키를 심습니다.',
  })
  @ApiQuery({ name: 'code', required: false })
  @ApiQuery({ name: 'state', required: false })
  @ApiFoundResponse({
    description: '서비스 홈으로 이동. 취소하거나 실패하면 쿠키가 없음',
  })
  async finish(
    @Req() req: Request,
    @Res() res: Response,
    @Query('code') code?: string,
    @Query('state') state?: string,
  ) {
    const savedState: unknown = req.cookies[STATE_COOKIE];
    res.clearCookie(STATE_COOKIE, this.cookieOptions);

    // 취소했거나 실패하면 로그인하지 않은 채로 돌아갑니다.
    if (code && state && state === savedState) {
      try {
        const googleSub = await this.googleService.getGoogleSub(code);
        const token = await this.authService.login(googleSub);
        res.cookie(SESSION_COOKIE, token, {
          ...this.cookieOptions,
          maxAge: 7 * DAY,
        });
      } catch (error) {
        // 오류 객체에는 구글 키가 들어 있을 수 있어 메시지만 남깁니다.
        this.logger.error(
          `구글 로그인 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`,
        );
      }
    }
    res.redirect(this.frontendUrl);
  }

  // POST /api/auth/logout
  @Post('auth/logout')
  @HttpCode(204)
  @ApiOperation({ summary: '로그아웃' })
  @ApiNoContentResponse({ description: '로그인 쿠키를 지움' })
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(SESSION_COOKIE, this.cookieOptions);
  }

  // GET /api/me: 로그인하지 않아도 오류가 아니라 { user: null }입니다.
  @Get('me')
  @ApiOperation({
    summary: '내 로그인 상태',
    description: '로그인하지 않아도 오류가 아니라 user가 null입니다.',
  })
  @ApiOkResponse({ type: MeDto })
  async me(@Req() req: Request): Promise<MeDto> {
    return {
      user: await this.authService.findUser(req.cookies[SESSION_COOKIE]),
    };
  }
}
