import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { eq } from 'drizzle-orm';
import { DbService } from '../db/db.service.js';
import { users } from '../db/schema.js';
import { createNickname } from './nickname.js';

export type CurrentUser = { id: number; nickname: string };

@Injectable()
export class AuthService {
  constructor(
    private readonly dbService: DbService,
    private readonly jwtService: JwtService,
  ) {}

  // 처음 온 사람이면 계정을 만들고, 로그인 쿠키에 넣을 토큰을 돌려줍니다.
  async login(googleSub: string): Promise<string> {
    const [user] = await this.dbService.db
      .insert(users)
      .values({ googleSub, nickname: createNickname() })
      // 이미 있는 계정이면 별명을 바꾸지 않고 id만 가져옵니다.
      .onConflictDoUpdate({ target: users.googleSub, set: { googleSub } })
      .returning({ id: users.id });
    return this.jwtService.signAsync({ userId: user.id });
  }

  // 로그인 쿠키의 주인을 찾습니다. 로그인하지 않았거나 쿠키가 잘못됐으면 null입니다.
  async findUser(token: string | undefined): Promise<CurrentUser | null> {
    if (!token) return null;

    let userId: number;
    try {
      ({ userId } = await this.jwtService.verifyAsync<{ userId: number }>(
        token,
      ));
    } catch {
      return null; // 기한이 지났거나 위조된 토큰
    }

    const [user] = await this.dbService.db
      .select({ id: users.id, nickname: users.nickname })
      .from(users)
      .where(eq(users.id, userId));
    return user ?? null;
  }
}
