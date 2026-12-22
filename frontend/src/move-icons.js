// Small cut-paper poses in Sifu Pak Mei forms, facing right like the fighter in guard.
const head = (x, y, tilt = 0) => `
  <path transform="translate(${x} ${y}) rotate(${tilt})" d="
    M-2 3.4L-2.1 1.9 -3.7 1 -3 .5 -4 -1.1 -3 -1.2 -3.3 -2.7 -2.2 -2.6
    Q-.4 -4.7 2 -3.3L3.8 -3.6 3 -2.4 4 -1.8 3 -1.3 3 -.1 3.6 .8 3 1
    2.6 2.7Q2.5 3.2 1 2.9L.5 4Z"/> `;

const poses = {
  punch: `
    ${head(32, 11, 8)}
    <path d="M19 21L26 14 32 14 33 20 25 25Z"/>
    <path d="M28 15L42 15 50 14 54 15 54 18 49 19 42 19 28 19Z"/>
    <path d="M29 16L34 18 37 13 39 14 36 21 28 20Z"/>
    <path d="M19 22L26 22 36 26 37 38 41 40 40 42 32 42 32 31 22 30 14 36 8 41 5 41 7 35 15 29Z"/>
    <path d="M27 15L18 12 11 12 8 14 11 10 18 10Z"/>
    <path opacity=".85" d="M3 15L22 14 18 16ZM1 19L19 18 15 20ZM47 11L56 14 51 16 58 17 50 19 56 21 47 19Z"/> `,
  kick: `
    ${head(22, 11, -6)}
    <path d="M18 15L24 14 29 19 27 25 20 23 17 19Z"/>
    <path d="M19 17L12 22 7 25 8 28 13 25 20 20Z"/>
    <path d="M24 16L29 17 31 12 33 13 31 20 24 19Z"/>
    <path d="M25 21L35 17 48 9 50 6 54 9 51 12 38 22 28 27 26 34 25 40 29 41 28 42 20 42 22 33 21 24Z"/>
    <path d="M21 17L13 14 8 14 5 12 10 12 15 11Z"/>
    <path opacity=".85" d="M33 32Q46 25 53 13 51 25 33 32ZM37 36Q48 31 53 24 48 33 37 36Z"/> `,
  special: `
    ${head(26, 11, 8)}
    <path d="M13 21L20 14 26 14 27 20 19 25Z"/>
    <path d="M24 15L34 15 41 13 42 9 44 10 43 17 34 18 24 18Z"/>
    <path d="M21 16L27 21 39 20 40 16 42 17 41 23 26 24 20 19Z"/>
    <path d="M13 22L20 22 31 26 32 38 37 40 36 42 27 42 27 31 18 31 10 37 5 41 3 41 5 35 11 29Z"/>
    <path d="M21 15L12 11 4 12 8 9 14 9Z"/>
    <path d="M46 15L50 10 51 3 53 10 59 7 55 14 60 17 54 20 58 26 51 23 48 33 48 23 44 20 52 16Z"/>
    <path opacity=".7" d="M2 16L14 15 12 17ZM2 22L9 20 8 22Z"/> `,
  stamp: `
    <g transform="rotate(14 30 23)">
      <path d="M22 9C22 -1 38 -1 38 9C38 13 34 14 34 19L37 22H23L26 19C26 14 22 13 22 9Z"/>
      <path d="M12 28L14 23Q15 21 18 21H42Q45 21 46 23L48 28ZM14 30H46V34H14Z"/>
    </g>
    <path d="M46 39L54 27 53 35 60 33 55 38 59 41 25 42 17 36 30 39Z"/>
    <path opacity=".75" d="M11 14Q14 4 27 1Q18 5 16 14ZM4 17Q5 9 12 5L8 16ZM46 19L53 5 50 22Z"/> `,
};

export function moveIcon(action) {
  return `<svg aria-hidden="true" viewBox="0 0 60 44" fill="currentColor">${poses[action]}</svg>`;
}
