import { ApiProperty } from '@nestjs/swagger';

class UserDto {
  @ApiProperty({ example: 7 })
  id: number;

  @ApiProperty({ example: '익명의 다람쥐' })
  nickname: string;
}

export class MeDto {
  @ApiProperty({
    type: UserDto,
    nullable: true,
    description: '로그인하지 않았으면 null',
  })
  user: UserDto | null;
}
