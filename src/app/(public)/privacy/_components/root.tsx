import { PageTitle } from "@/app/_components/ui/page-title";

const LINK_CLASS_NAME = "underline underline-offset-4 hover:opacity-70";

/** Google アナリティクスの利用規約（第 7 条）が、利用していることの開示を求めている */
export const Root = () => {
  return (
    <>
      <PageTitle title="PRIVACY" subtitle="プライバシーポリシー" />
      <main className="flex flex-col gap-y-4 px-3 py-6 text-sm leading-relaxed">
        <p>
          本サイトでは、利用状況を知るために Google
          アナリティクスを使用しています。Google アナリティクスは Cookie
          を使い、閲覧したページや端末の種類などの情報を集めて Google
          に送信します。閲覧した方の氏名やメールアドレスを送ることはありません。
        </p>
        <p>
          Google による情報の使用については、
          <a
            href="https://policies.google.com/technologies/partner-sites?hl=ja"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASS_NAME}
          >
            Google のサービスを使用するサイトやアプリから収集した情報の Google
            による使用
          </a>
          をご覧ください。計測を望まない場合は、ブラウザの設定で Cookie
          を無効にするか、
          <a
            href="https://tools.google.com/dlpage/gaoptout?hl=ja"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASS_NAME}
          >
            オプトアウト アドオン
          </a>
          をご利用ください。
        </p>
      </main>
    </>
  );
};
