/** Bentuk organik dekoratif untuk panel navy. Induknya harus `relative overflow-hidden`. */
export function Blobs({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}>
      <svg viewBox="0 0 400 300" fill="none" className="absolute -top-px -right-px w-[min(46%,30rem)]">
        <path d="M400 0V188C362 214 322 196 306 158C288 114 244 128 208 98C174 70 182 26 196 0Z" fill="#1A5D94" />
        <path d="M168 0C160 44 176 88 214 112C252 136 276 132 294 172C312 212 356 226 400 206" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.2" />
      </svg>
      <svg viewBox="0 0 300 200" fill="none" className="absolute -bottom-px -left-px w-[min(38%,20rem)]">
        <path d="M0 200V84C30 58 72 66 92 100C112 134 150 118 176 146C194 166 196 186 194 200Z" fill="#FFAF00" />
        <path d="M0 62C40 40 88 52 108 90C126 124 164 106 192 138C210 158 214 182 212 200" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.2" />
      </svg>
    </div>
  );
}
