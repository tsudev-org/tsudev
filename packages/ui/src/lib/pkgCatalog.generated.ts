// SINH TỰ ĐỘNG bởi scripts/pkg-catalog-sync.js - ĐỪNG SỬA TAY. Cập nhật: `npm run pkg:catalog`.
// Nguồn: https://pkg.tsumind.com/catalog.json · https://raw.githubusercontent.com/tsumind-org/scoop-bucket/main/catalog.json · https://raw.githubusercontent.com/tsumind-org/homebrew-tap/main/catalog.json
// Chỉ gồm gói ĐÃ cài thử được trong từng kho (PACKAGING.md mục 8); bỏ gói có replacedBy.
/* eslint-disable */
export const PKG_CATALOG = {
  schema: 1,
  fingerprint: '388310F47FA8224D76C0A9C79745B6AF3EA33C74',
  pkg: [
    {
      name: 'lotus-share',
      version: '26.11.1901-1',
      arch: ['arm64', 'x64'],
      homepage: 'https://lotus.tsumind.com',
    },
    {
      name: 'tsudev-files',
      version: '2.4.1-vn.1',
      arch: ['arm64', 'x64'],
      homepage: 'https://files.tsumind.com',
    },
    {
      name: 'tsudev-luyen-go-phim',
      version: '26.11.1201-1',
      arch: ['x64'],
      homepage: 'https://luyen-go-phim.tsudev.com',
    },
    {
      name: 'tsudev-sound-db',
      version: '26.11.1705-1',
      arch: ['x64'],
      homepage: 'https://sound.tsudev.com',
    },
  ],
  scoop: [
    {
      name: 'lotus-share',
      version: '26.11.1901',
      arch: ['any'],
      homepage: 'https://lotus.tsumind.com',
    },
    {
      name: 'sound-db',
      version: '26.12.0101',
      arch: ['64bit'],
      homepage: 'https://sound.tsudev.com',
    },
    {
      name: 'tsucontact',
      version: '26.11.2201',
      arch: ['any'],
      homepage: 'https://contact.tsudev.com',
    },
    {
      name: 'tsucwico',
      version: '26.11.1002',
      arch: ['64bit'],
      homepage: 'https://cwico.tsumind.com',
    },
    {
      name: 'tsudisk',
      version: '26.11.2702',
      arch: ['64bit'],
      homepage: 'https://disk.tsumind.com',
    },
    {
      name: 'tsufiles',
      version: '2.4.1-vn.1',
      arch: ['any'],
      homepage: 'https://files.tsumind.com',
    },
    {
      name: 'tsuswico',
      version: '26.11.2201',
      arch: ['any'],
      homepage: 'https://swico.tsumind.com',
    },
    {
      name: 'tsutmylink',
      version: '26.12.0401',
      arch: ['64bit'],
      homepage: 'https://tmylink.tsumind.com',
    },
    {
      name: 'tsutramon',
      version: '26.12.0101',
      arch: ['32bit', '64bit', 'arm64'],
      homepage: 'https://tramon.tsumind.com',
    },
  ],
  brew: [
    {
      name: 'lotus-share',
      version: '26.11.1901',
      arch: ['any'],
      homepage: 'https://lotus.tsumind.com',
    },
    {
      name: 'sound-db',
      version: '26.12.0101',
      arch: ['any'],
      homepage: 'https://sound.tsudev.com',
    },
    {
      name: 'tsufiles',
      version: '2.4.1-vn.1',
      arch: ['arm64', 'x64'],
      homepage: 'https://files.tsumind.com',
    },
  ],
} as const;
