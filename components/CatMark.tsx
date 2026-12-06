/** แมวจิบิหลับตา โลโก้ประจำร้าน KT (ลายเส้นสีดำ) */
export default function CatMark({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="30 28 60 66"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M74 86c8 1 13-2 13-7c0-4-4-5-5-2" />
      <path
        fill="#fff"
        d="M48 90C44 90 43 84 45 79C40 77 35 72 35 64C35 58 37 52 41 48C40 43 40 38 42 34C43 32 45 32 46.5 33.5C49 36 51 39 53 41C57 40 63 40 67 41C69 39 71 36 73.5 33.5C75 32 77 32 78 34C80 38 80 43 79 48C83 52 85 58 85 64C85 72 80 77 75 79C77 84 76 90 72 90Z"
      />
      <path d="M47 60.5q3.5 3 7 0M66 60.5q3.5 3 7 0M57 66.3q1.5 1.8 3 0q1.5 1.8 3 0" />
    </svg>
  );
}
