# 배포 가이드

KCLOUD VM에서 칠 명령어를 순서대로 적었습니다. 구성과 그 이유는 [planning.md](planning.md) 6장에 있습니다.

- VM은 Ubuntu라고 보고 적었습니다.
- 모든 `docker compose` 명령은 VM의 **`deploy` 폴더에서** 실행합니다. 레포 맨 위 폴더에서 실행하면 개발용 DB가 켜집니다.
- `<이름>`처럼 적힌 곳은 실제 값으로 바꿉니다.

| 파일 | 하는 일 |
|---|---|
| `deploy/docker-compose.yml` | `web`, `api`, `db` 컨테이너 구성 |
| `deploy/.env` | 주소와 비밀 값. VM에만 있고 GitHub에는 올리지 않습니다 |
| `frontend/Dockerfile`, `frontend/nginx.conf` | 화면을 빌드해 Nginx로 제공. `/api`는 `api`로 넘김 |
| `backend/Dockerfile`, `backend/migrate.js` | 백엔드 빌드. 켜질 때 DB 마이그레이션을 먼저 실행 |

## 1. 첫 배포

### Docker 설치

`docker compose version`이 나오면 이미 설치된 것이니 넘어갑니다.

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
```

VM에서 나갔다가 다시 접속하면 `sudo` 없이 `docker`를 쓸 수 있습니다.

### 코드 받기와 환경변수 채우기

```bash
git clone https://github.com/madcamp-official/26w-w1-c1-06.git
cd 26w-w1-c1-06/deploy
cp .env.example .env
chmod 600 .env

# DB 비밀번호와 JWT_SECRET을 무작위 값으로 채웁니다. 첫 배포 때 한 번만 실행합니다.
sed -i "s/^DB_PASSWORD=.*/DB_PASSWORD=$(openssl rand -hex 24)/" .env
sed -i "s/^JWT_SECRET=.*/JWT_SECRET=$(openssl rand -hex 32)/" .env

# 나머지 값을 직접 적습니다. 저장은 Ctrl+O, Enter. 나가기는 Ctrl+X.
nano .env
```

| 이름 | 넣을 값 |
|---|---|
| `SITE_URL` | `https://<이름>.madcamp-kaist.org`. 끝에 `/`를 붙이지 않습니다. 이름은 [2장](#키-넣기와-이름-확인)의 방법으로 확인합니다 |
| `DB_PASSWORD`, `JWT_SECRET` | 위 명령이 채웠습니다. DB 비밀번호를 직접 정한다면 영어와 숫자만 씁니다. `@`, `/`, `#` 같은 글자는 접속 주소를 깨뜨립니다 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | 내 컴퓨터의 `backend/.env`에 있는 값 |
| `GEMINI_API_KEY` | 내 컴퓨터의 `backend/.env`에 있는 값 |

`FRONTEND_URL`과 `GOOGLE_CALLBACK_URL`은 `SITE_URL`로 저절로 만들어집니다.

### 켜기

```bash
docker compose up -d --build
docker compose ps
curl http://127.0.0.1:8080/api/health
```

처음에는 몇 분 걸립니다. 마지막 명령에 `{"server":"ok","database":"ok"}`가 나오면 성공입니다. `502`가 나오면 `api`가 아직 켜지는 중이니 몇 초 뒤에 다시 해 봅니다.

VM을 껐다 켜도 컨테이너는 저절로 다시 켜집니다.

## 2. 터널로 외부 주소 연결

터널은 VM의 `http://localhost:8080`을 `https://<이름>.madcamp-kaist.org`로 이어 줍니다. 방문자는 VPN 없이 들어올 수 있습니다. 메일로 받은 `dns_`로 시작하는 키로 캠프의 DNS API를 불러 직접 연결합니다. 자세한 내용은 노션의 [무료 도메인 신청 및 사용](https://app.notion.com/p/madcamp/5795a1b835578212ad1e0138cbe7ea7b) 7장에 있습니다.

모든 명령은 VM에서 실행합니다. `dns_` 키와 아래에서 받는 `installCommand`는 비밀 값이니 GitHub나 대화방에 올리지 않습니다.

### 키 넣기와 이름 확인

```bash
# 실행한 뒤 키를 붙여 넣고 Enter. 화면에는 아무것도 보이지 않습니다.
read -rs API_KEY
```

```bash
BASE_URL=https://dns.madcamp-kaist.org
curl -s -H "Authorization: Bearer $API_KEY" $BASE_URL/v1/me
```

응답의 `subdomain`이 `alice.madcamp-kaist.org`라면 `<이름>`은 `alice`입니다. `deploy/.env`의 `SITE_URL`도 이 이름이어야 합니다.

VM에서 나갔다 오면 `API_KEY`와 `BASE_URL`이 사라지니 다시 넣습니다.

다른 이름을 쓰고 싶으면 먼저 신청합니다. 소문자 영어, 숫자, 하이픈만 되고 최대 5개까지입니다.

```bash
curl -s -X POST -H "Authorization: Bearer $API_KEY" -H "Content-Type: application/json" \
  -d '{"subdomain": "<이름>"}' $BASE_URL/v1/subdomains
```

### cloudflared 설치와 등록

VM마다 한 번만 합니다. `uname -m`이 `aarch64`로 나오면 아래 주소의 `amd64`를 `arm64`로 바꿉니다.

```bash
curl -fL --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared.deb
cloudflared --version

# 터널 만들기. 이미 있으면 있는 터널을 알려 줍니다.
curl -s -X POST -H "Authorization: Bearer $API_KEY" $BASE_URL/v1/tunnels
```

응답의 `installCommand`에서 따옴표 안의 `sudo cloudflared service install ...`을 그대로 복사해 실행합니다. VM을 다시 켜도 저절로 연결됩니다.

```bash
sudo systemctl status cloudflared   # active (running)이면 성공. 나가기는 q
```

VM을 새로 만들었다면 설치부터 다시 하고, `installCommand`는 `curl -s -H "Authorization: Bearer $API_KEY" $BASE_URL/v1/tunnels/token`으로 다시 받습니다.

### 주소를 8080 포트에 연결

```bash
curl -s -X POST -H "Authorization: Bearer $API_KEY" -H "Content-Type: application/json" \
  -d '{"subdomain": "<이름>", "localPort": 8080}' $BASE_URL/v1/tunnels/hostnames

# 연결된 주소 목록
curl -s -H "Authorization: Bearer $API_KEY" $BASE_URL/v1/tunnels
```

- 주소는 `<이름>.madcamp-kaist.org`처럼 한 단계로만 만듭니다. `api.<이름>`처럼 두 단계면 HTTPS 오류가 납니다.
- Nginx가 화면과 `/api`를 모두 8080에서 받으므로 주소는 하나면 됩니다.
- API는 1분에 30번, 만들기와 지우기는 1분에 10번까지 부를 수 있습니다.

VPN을 끄고 브라우저에서 `https://<이름>.madcamp-kaist.org/health`를 열어 "백엔드와 DB에 연결됐어요."가 나오면 연결된 것입니다.

## 3. Google OAuth 설정

[Google Cloud Console](https://console.cloud.google.com/auth/clients)에서 개발할 때 만든 프로젝트를 고릅니다.

1. **Clients(클라이언트)** 에서 쓰고 있는 웹 클라이언트를 엽니다.
2. **Authorized redirect URIs(승인된 리디렉션 URI)** 에 아래 주소를 추가하고 저장합니다. 개발용 `http://localhost:4000/...` 주소는 지우지 않습니다.

   ```
   https://<이름>.madcamp-kaist.org/api/auth/google/callback
   ```

3. **Audience(대상)** 의 상태가 "테스트"이면 **Publish app(앱 게시)** 을 눌러 공개로 바꿉니다.

바꾼 내용이 적용되기까지 5분에서 몇 시간이 걸릴 수 있습니다. 배포 주소에서 로그인해 보고, 팀원이 아닌 계정으로도 해 봅니다.

## 4. 코드 업데이트

`main`에 합친 뒤 VM에서 실행합니다. 테이블이 바뀌었을 수 있으니 [DB 백업](#6-db-백업)을 먼저 합니다.

```bash
cd ~/26w-w1-c1-06/deploy
git pull --ff-only
docker compose up -d --build
curl http://127.0.0.1:8080/api/health

# 예전 이미지를 지워 디스크를 비웁니다.
docker image prune -f
```

- 새 마이그레이션은 `api`가 켜질 때 저절로 적용됩니다.
- `api`가 바뀌는 몇 초 동안은 요청이 실패합니다.
- `.env`만 바꿨다면 `docker compose up -d`만 실행합니다. `docker compose restart`로는 새 값이 들어가지 않습니다.

## 5. 상태와 로그 보기

```bash
docker compose ps                       # 켜져 있는지
docker compose logs -f api              # 백엔드 로그를 계속 보기. 나가기는 Ctrl+C
docker compose logs --tail 100 web      # 접속 기록 100줄
docker compose logs --tail 100 db
sudo journalctl -u cloudflared -n 100   # 터널 로그
```

## 6. DB 백업

```bash
mkdir -p ~/backups
docker compose exec -T db pg_dump -U postgres --clean --if-exists gomin_court > ~/backups/gomin_$(date +%Y%m%d_%H%M).sql
ls -lh ~/backups
```

파일 크기가 0이 아닌지 확인합니다. 내 컴퓨터로 가져오려면 내 컴퓨터의 PowerShell에서 실행합니다. 사용자의 글이 들어 있으니 GitHub에 올리지 않습니다.

```powershell
scp <계정>@<VM 주소>:backups/<파일 이름>.sql .
```

되돌리기. **지금 DB의 내용은 사라지고** 백업한 때로 돌아갑니다.

```bash
docker compose stop api
docker compose exec -T db psql -q -1 -v ON_ERROR_STOP=1 -U postgres gomin_court < ~/backups/<파일 이름>.sql
docker compose start api
```

중간에 오류가 나면 아무것도 바뀌지 않습니다.

## 하지 말 것

- `docker compose down -v`: `-v`를 붙이면 **DB 데이터가 모두 지워집니다.** 끄기만 할 때는 `docker compose down`을 씁니다.
- `--scale api=2`: 1분마다 도는 마감 작업이 겹칩니다.

## 안 될 때

| 증상 | 확인할 것 |
|---|---|
| `required variable ... is missing a value` | `deploy` 폴더에서 실행했는지, `.env`에 그 값을 채웠는지 |
| 화면은 나오는데 API가 502 | `docker compose logs --tail 50 api`. 켜지는 중이거나 오류로 계속 다시 켜지는 중입니다 |
| `password authentication failed` | `DB_PASSWORD`는 DB를 처음 만들 때만 적용됩니다. 처음 값으로 되돌립니다 |
| 배포 주소만 안 열림 | VM에서 `curl http://127.0.0.1:8080/api/health`가 되면 터널 문제입니다. `sudo systemctl status cloudflared`와 [2장](#주소를-8080-포트에-연결)의 연결된 주소 목록을 봅니다 |
| 구글 화면에 `redirect_uri_mismatch` | Google에 등록한 주소와 `SITE_URL`이 정확히 같은지 |
| 구글에서 돌아왔는데 로그인이 안 됨 | 배포 주소(`https://`)로 접속했는지, `docker compose logs api`에 "구글 로그인 실패"가 있는지 |
| 로그에 `backend/.env에 ... 넣어 주세요` | 배포에서는 `deploy/.env`에 넣고 `docker compose up -d` |

## 내 컴퓨터에서 시험하기

개발 서버(3000, 4000, 5432번)를 켜 둔 채로 할 수 있습니다. 컨테이너와 볼륨 이름이 `gomin-court-prod`로 시작해서 개발용 DB와 섞이지 않습니다.

1. `deploy` 폴더에서 `.env.example`을 `.env`로 복사하고 `SITE_URL=http://localhost:8080`, `DB_PASSWORD`, `JWT_SECRET`을 채웁니다.
2. `docker compose up -d --build`를 실행하고 http://localhost:8080 을 엽니다.
3. 끝나면 `docker compose down -v`로 시험용 데이터까지 지웁니다. 이 명령은 VM에서 쓰지 않습니다.
