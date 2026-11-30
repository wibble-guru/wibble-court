/// <reference types="vite/client" />
/// <reference types="@wibble-guru/boilerplate/env" />

interface ImportMetaEnv {
  /** 결과 API 서버 주소 (#117). 비어 있으면 결과를 게임 안에서 계산한다 */
  readonly VITE_API_BASE_URL?: string;
}
