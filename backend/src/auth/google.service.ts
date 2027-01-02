import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';

// 구글과 주고받는 일만 맡습니다.
@Injectable()
export class GoogleService {
  constructor(private readonly config: ConfigService) {}

  // 구글 로그인 화면의 주소를 만듭니다.
  // openid만 요청하므로 이름, 이메일, 사진은 받지 않습니다.
  getLoginUrl(state: string): string {
    return this.createClient().generateAuthUrl({
      scope: 'openid',
      state,
      prompt: 'select_account', // 계정이 여러 개일 수 있어 항상 고르게 합니다.
    });
  }

  // 구글이 준 일회용 code를 구글 계정 식별값(sub)으로 바꿉니다.
  async getGoogleSub(code: string): Promise<string> {
    const client = this.createClient();
    const { tokens } = await client.getToken(code);
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token ?? '',
      audience: this.config.get<string>('GOOGLE_CLIENT_ID'),
    });
    const sub = ticket.getPayload()?.sub;
    if (!sub) throw new Error('구글 응답에 계정 식별값이 없습니다.');
    return sub;
  }

  private createClient(): OAuth2Client {
    const clientId = this.config.get<string>('GOOGLE_CLIENT_ID');
    const clientSecret = this.config.get<string>('GOOGLE_CLIENT_SECRET');
    const redirectUri = this.config.get<string>('GOOGLE_CALLBACK_URL');
    // 키가 없어도 서버는 켜지고, 로그인할 때만 알려 줍니다.
    if (!clientId || !clientSecret || !redirectUri) {
      throw new ServiceUnavailableException(
        'backend/.env에 GOOGLE_로 시작하는 값 3개를 넣어 주세요.',
      );
    }
    return new OAuth2Client({ clientId, clientSecret, redirectUri });
  }
}
