import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import {
  MY_MEMBER_ID_KEY,
  saveMyMemberId,
  useMyMemberId,
} from "@/app/(public)/_components/my-page/use-my-member-id";

const MyMemberId = () => String(useMyMemberId());

const currentId = () => renderHook(() => useMyMemberId()).result.current;

beforeEach(() => {
  localStorage.clear();
});

describe("useMyMemberId", () => {
  it("保存した ID を返す", () => {
    localStorage.setItem(MY_MEMBER_ID_KEY, "12");

    expect(currentId()).toBe(12);
  });

  it("何も保存していなければ null を返す", () => {
    expect(currentId()).toBeNull();
  });

  it.each(["", "abc", "1.5", "-1", " 3", "3番"])(
    "整数でない値 %j は、選んでいない扱いにする",
    (value) => {
      localStorage.setItem(MY_MEMBER_ID_KEY, value);

      expect(currentId()).toBeNull();
    },
  );

  it("サーバー描画では、まだ分からないことを undefined で表す", () => {
    localStorage.setItem(MY_MEMBER_ID_KEY, "12");

    expect(renderToString(<MyMemberId />)).toBe("undefined");
  });

  it("別のタブで変わったら、画面にも反映する", () => {
    const { result } = renderHook(() => useMyMemberId());

    act(() => {
      localStorage.setItem(MY_MEMBER_ID_KEY, "7");
      window.dispatchEvent(new StorageEvent("storage"));
    });

    expect(result.current).toBe(7);
  });
});

describe("saveMyMemberId", () => {
  it("端末に保存し、同じタブの画面にも反映する", () => {
    const { result } = renderHook(() => useMyMemberId());

    act(() => saveMyMemberId(5));

    expect(localStorage.getItem(MY_MEMBER_ID_KEY)).toBe("5");
    expect(result.current).toBe(5);
  });

  it("null を渡すと、保存した値を消す", () => {
    localStorage.setItem(MY_MEMBER_ID_KEY, "5");
    const { result } = renderHook(() => useMyMemberId());

    act(() => saveMyMemberId(null));

    expect(localStorage.getItem(MY_MEMBER_ID_KEY)).toBeNull();
    expect(result.current).toBeNull();
  });
});

describe("localStorage を使えない環境", () => {
  beforeEach(() => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
  });

  it("読み取りで例外にならず、選んでいない扱いにする", () => {
    expect(currentId()).toBeNull();
  });

  it("保存と解除をしても例外にならない", () => {
    expect(() => saveMyMemberId(5)).not.toThrow();
    expect(() => saveMyMemberId(null)).not.toThrow();
  });
});
