# CHAR-04 · 대표 캐릭터의 움직임과 제품 화면

사용자의 이번 요청으로 CHAR-03R 개선판을 모션 제작 기준으로 채택했다. 기준 원화와 앞선 쇼케이스는 기존 경로에 보존한다. 실제 사용자 자산·금융·모니터링 데이터는 사용하지 않는다.

- Claude가 동작 연출과 미술 교정을 주도한다. 첫 대기·걷기·로딩·작업·성공을 승인 원화와 비교해 본 뒤 달리기·생각·검색·잠듦·오류·축하로 확장한다.
- Codex는 원본 참조 이미지 생성, 네이티브 프레임·시트, 공통 재생기, 플레이그라운드, 데이터 모션과 서비스 검증 화면을 맡는다. 기본 대기의 첫 장은 CHAR-03R의 주머니 자세다. 작은 UI의 상태 문구와 숫자는 캐릭터 없이도 읽힌다.
- Reviewer는 실제 재생, 명암·작은 크기, 단발 끝 자세·모션 줄이기, 빠른 상태 변경, 표시 끔과 수치 정확도를 확인한다. 기능과 취향은 따로 기록한다. Leader는 검증·공개 GIF·스크린샷·배포를 맡는다.

쇼케이스는 CHAR-02와 CHAR-03R의 캐릭터를 같은 무대에 놓고 비교한다. 사용자는 업무 화면에서 캐릭터를 끄거나 어두운 무대의 외곽선을 조절할 수 있다.

## 같은 동작을 세 환경에서 보는 방법

[통합 쇼케이스](https://eunsujeo.github.io/pixel-design-lab-preview/experiments/CHAR-04/)의 원화 비교를 누르면 같은 강변 무대에서 두 인물을 볼 수 있다. 아래의 자산 관리에서 입금을 합산하거나 모니터링에서 샘플 연결을 끊었다가 복구하면, 큰 무대의 인물과 작은 작업 상태에서 필요한 동작이 어떻게 다른지 볼 수 있다.

[모션 작업대](https://eunsujeo.github.io/pixel-design-lab-preview/experiments/CHAR-04/motion.html)에서는 동작을 멈추고 한 장씩 넘기거나, 32px와 64px의 같은 장을 비교할 수 있다. 기본 대기의 첫 프레임은 두 해상도 모두 CHAR-03R 정면 PNG와 일치한다. 각 GIF의 디코딩 결과는 아틀라스와 프레임별로 대조한다. 저장소 루트에서 Pillow가 설치된 Python으로 `python3 experiments/CHAR-04/tools/verify.py`를 실행하면 재확인할 수 있다.

[데이터 모션](https://eunsujeo.github.io/pixel-design-lab-preview/experiments/CHAR-04/data.html)에서 기간을 바꾸거나 원자료의 한 값을 편집하면 변화한 숫자 자리와 그래프를 함께 볼 수 있다. 이전 기간의 결측값과 관측된 0을 구별하고 선·영역 차트에서 결측일을 이어 그리지 않는다.

로컬에서는 저장소 루트에서 `python3 -m http.server 4180 --bind 127.0.0.1`로 정적 서버를 열고 [쇼케이스](http://127.0.0.1:4180/experiments/CHAR-04/)에 접속한다. [데스크톱·모바일 캡처](../reviews/evidence/CHAR-04/README.md) · [Reviewer의 관찰과 재검](../reviews/CHAR-04.md)
