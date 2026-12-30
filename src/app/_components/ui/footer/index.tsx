import Image from "next/image";
import Link from "next/link";

export const Footer = () => {
  return (
    <footer className="text-white h-(--size-footer-height)">
      <div className="bg-primary py-4">
        <div className="flex justify-center">
          <Image
            src="/images/logo.png"
            alt="Albatross"
            width={80}
            height={80}
          />
        </div>
        <ul className="flex items-center justify-center gap-4 mt-3">
          <li>
            <Image
              src="/images/sns/youtube.png"
              alt="YouTube"
              width={40}
              height={40}
            />
          </li>
        </ul>
      </div>
      <div className="bg-secondary flex flex-wrap items-center justify-center gap-x-4 text-xxs">
        <Link
          href="/privacy"
          className="py-2 underline underline-offset-2 hover:opacity-70"
        >
          プライバシーポリシー
        </Link>
        <small className="py-2 text-xxs">
          © Albatross. All rights reserved.
        </small>
      </div>
    </footer>
  );
};
