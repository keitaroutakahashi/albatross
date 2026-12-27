import { render, screen } from "@testing-library/react";
import Layout from "@/app/(public)/layout";
import NotFound from "@/app/(public)/not-found";

vi.mock("next/image", () => ({ default: () => null }));
vi.mock("next/navigation", () => ({ usePathname: () => "/members/999999" }));

describe("公開ページの Not Found", () => {
  it("公開ページの枠の中に表示しても、ヘッダーとフッターは 1 つずつにする", () => {
    render(
      <Layout>
        <NotFound />
      </Layout>,
    );

    expect(screen.getByText("Not Found")).toBeInTheDocument();
    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getAllByRole("contentinfo")).toHaveLength(1);
  });
});
