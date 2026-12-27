// @types/jsdom を入れずに済むよう、ts-league・vcuda のパーサーが使う範囲だけ宣言する
declare module "jsdom" {
  export class JSDOM {
    constructor(html: string);
    window: Window & typeof globalThis;
  }
}
