import { render } from "@testing-library/react";
import Layout from "@/app/(public)/layout";

vi.mock("next/image", () => ({ default: () => null }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const findGoogleTag = () =>
  document.querySelector('script[src^="https://www.googletagmanager.com/"]');

describe("公開ページのアクセス解析", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("測定 ID が無ければ（開発・プレビュー）、Google のタグを読み込まない", () => {
    vi.stubEnv("GA_MEASUREMENT_ID", "");
    render(<Layout>ページ</Layout>);

    expect(findGoogleTag()).toBeNull();
  });

  it("測定 ID があれば、その ID で Google のタグを読み込む", () => {
    vi.stubEnv("GA_MEASUREMENT_ID", "G-TEST");
    render(<Layout>ページ</Layout>);

    expect(findGoogleTag()).toHaveAttribute(
      "src",
      "https://www.googletagmanager.com/gtag/js?id=G-TEST",
    );
  });
});
