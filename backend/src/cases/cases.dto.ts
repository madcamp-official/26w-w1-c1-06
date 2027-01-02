import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import type { Category } from '../ai/ai.service.js';
import { caseCategory, caseStatus, voteChoice } from '../db/schema.js';

type Status = (typeof caseStatus.enumValues)[number];
type Choice = (typeof voteChoice.enumValues)[number];

// 고민 목록을 고르는 조건입니다. 주소에 없는 값은 여기 적은 기본값을 씁니다.
export class ListCasesDto {
  // closed에는 판결 완료와 판결 불가가 모두 들어갑니다.
  @ApiPropertyOptional({
    enum: ['open', 'closed'],
    default: 'open',
    description: 'open: 진행 중, closed: 판결 완료와 판결 불가',
  })
  @IsIn(['open', 'closed'])
  status: 'open' | 'closed' = 'open';

  @ApiPropertyOptional({
    enum: ['votes', 'latest'],
    default: 'votes',
    description: 'votes: 투표수 순, latest: 최신순',
  })
  @IsIn(['votes', 'latest'])
  sort: 'votes' | 'latest' = 'votes';

  @ApiPropertyOptional({
    enum: caseCategory.enumValues,
    enumName: 'Category',
    description: '비우면 전체',
  })
  @IsOptional()
  @IsIn(caseCategory.enumValues)
  category?: Category;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100_000,
    default: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100_000)
  page: number = 1;
}

// 여기부터는 응답의 모양입니다.
class VoteCountsDto {
  @ApiProperty({ example: 71 })
  a: number;

  @ApiProperty({ example: 42 })
  b: number;

  @ApiProperty({ example: 15 })
  neither: number;
}

// 카드와 상세에 똑같이 들어 있는 값
class CaseBaseDto {
  @ApiProperty({ example: 13 })
  id: number;

  @ApiProperty({ enum: caseCategory.enumValues, enumName: 'Category' })
  category: Category;

  @ApiProperty({ example: '잠수 탄 팀원, 발표 자료에서 이름 빼도 되나요?' })
  title: string;

  @ApiProperty({
    example: '4명이서 하는 팀플인데 한 명이 2주째 답이 없어요.',
  })
  body: string;

  @ApiProperty({
    enum: caseStatus.enumValues,
    enumName: 'CaseStatus',
    description: 'OPEN: 재판 중, CLOSED: 판결 완료, DEFERRED: 판결 불가',
  })
  status: Status;

  @ApiProperty({
    example: false,
    description: '단독 1위가 없어서 한 번이라도 연장했는지',
  })
  extended: boolean;

  @ApiProperty({ example: 128 })
  voteCount: number;

  @ApiProperty({ example: 41, description: '답글까지 센 댓글 수' })
  commentCount: number;

  @ApiProperty({ example: '2027-01-02T03:00:00.000Z' })
  closesAt: Date;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: '최종 결정. CLOSED가 아니면 null',
  })
  decision: string | null;
}

export class CaseCardDto extends CaseBaseDto {
  @ApiProperty({ example: false, description: '내가 쓴 고민인지' })
  isMine: boolean;

  @ApiProperty({ example: false, description: '내가 투표했는지' })
  voted: boolean;

  @ApiProperty({
    type: VoteCountsDto,
    nullable: true,
    description: '득표수. 재판 중이면 항상 null',
  })
  votes: VoteCountsDto | null;
}

export class CaseListDto {
  @ApiProperty({ type: [CaseCardDto] })
  items: CaseCardDto[];
}

export class CasePageDto extends CaseListDto {
  @ApiProperty({ example: true, description: '다음 페이지가 있는지' })
  hasMore: boolean;
}

export class TodayCaseDto {
  @ApiProperty({
    type: CaseCardDto,
    nullable: true,
    description: '뽑힌 고민이 없으면 null',
  })
  item: CaseCardDto | null;
}

class ViewerDto {
  @ApiProperty({ example: false })
  isAuthor: boolean;

  @ApiProperty({
    enum: voteChoice.enumValues,
    nullable: true,
    example: null,
    description: '내가 고른 선택지. 투표하지 않았으면 null',
  })
  myChoice: Choice | null;

  @ApiProperty({
    example: true,
    description: '로그인했고, 재판 중이고, 글쓴이가 아니고, 투표하지 않음',
  })
  canVote: boolean;

  @ApiProperty({
    example: false,
    description: '마감됐거나, 글쓴이거나, 투표함',
  })
  canSeeResult: boolean;
}

export class CaseDetailDto extends CaseBaseDto {
  @ApiProperty({ example: '이름을 뺀다' })
  optionA: string;

  @ApiProperty({ example: '이름을 남긴다' })
  optionB: string;

  @ApiProperty({
    example: '이름은 기여의 기록이에요.',
    description: 'A를 편드는 한책임의 판결문',
  })
  verdictA: string;

  @ApiProperty({
    example: '집안일은 미리 말하기 어려울 때가 있어요.',
    description: 'B를 편드는 유사정의 판결문',
  })
  verdictB: string;

  @ApiProperty({ example: '익명의 고라니' })
  authorNickname: string;

  @ApiProperty({
    enum: voteChoice.enumValues,
    nullable: true,
    example: null,
    description: '1위 선택지. CLOSED가 아니면 null',
  })
  result: Choice | null;

  @ApiProperty({ example: '2027-01-01T03:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({
    type: VoteCountsDto,
    nullable: true,
    description: '득표수. viewer.canSeeResult가 false면 null',
  })
  votes: VoteCountsDto | null;

  @ApiProperty({
    type: [String],
    example: [],
    description: '이긴 편의 최근 의견 2개까지. CLOSED가 아니면 빈 배열',
  })
  opinions: string[];

  @ApiProperty({ description: '보는 사람에 따라 달라지는 값' })
  viewer: ViewerDto;
}
