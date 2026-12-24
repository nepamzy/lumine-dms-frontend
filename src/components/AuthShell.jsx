import trio from "../assets/bottles/trio.webp";

// Sign in, sign up and password pages: the form first, and on big screens the
// three flavours standing beside it. Phones never download the picture.
export default function AuthShell({ title, children, wide = false }) {
  return (
    <div className="bg-white lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="px-5 sm:px-8 pt-8 pb-14 sm:pt-14 sm:pb-20">
        <div className={`mx-auto w-full ${wide ? "max-w-[34rem]" : "max-w-[25rem]"}`}>
          <h1 className="text-[2.1rem] sm:text-5xl leading-[1.02]">{title}</h1>
          {children}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="hidden lg:block relative overflow-hidden text-white"
        style={{ background: "radial-gradient(90% 70% at 50% 42%, #2458cf 0%, #143a94 45%, #0a2357 100%)" }}
      >
        <div className="sticky top-[72px] h-[calc(100vh-72px)] max-h-[860px] min-h-[520px] flex flex-col items-center justify-end">
          <picture className="block h-[78%]">
            <source media="(min-width: 1024px)" srcSet={trio} />
            <img alt="" width="1072" height="1212" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" className="h-full w-auto object-contain object-bottom" />
          </picture>
          <div className="shelf-lip w-full shrink-0" />
          <div className="w-full h-16 bg-navy-900 shrink-0" />
        </div>
      </div>
    </div>
  );
}
