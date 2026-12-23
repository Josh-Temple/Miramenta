# Miramenta

**Visual, Photography, Painting & Cinema Atlas for the AI Era**  
絵画手法・写真撮影技法・映画演出・構図を、**1変数 Before/After 比較**と**画像・動画生成AI向け構造化語彙（MCP対応）**で体系化するオープンなビジュアル表現図鑑です。

Web UI パターン・Design Styles・コード監査を担う姉妹サイト **[Fragmenta NEXT](https://fragmenta-next.pages.dev/)** と相互リンク・`llms.txt`・MCP で連携します。

## 4つの分野（Disciplines）

| ID Prefix | 分野 | 扱う内容 |
| :--- | :--- | :--- |
| `CP-###` | **Composition**（構図・フレーミング） | 三分割交点・視線余白・ネガティブスペース・導線設計 |
| `PH-###` | **Photography**（写真撮影技法） | 焦点距離圧縮（35mm vs 85mm）・被写界深度・レンブラント光 |
| `PT-###` | **Painting**（絵画手法） | キアロスクーロ（明暗法）・ヴェラトゥーラ（透明層重ね）・絵肌 |
| `CN-###` | **Cinema**（映画演出・カメラ） | ドリーイン vs 光学ズーム・ディープフォーカス・空間視差 |

## ディレクトリ構成

```text
Miramenta/
├── data/entries.json               # 単一ソース（UI・API・llms.txt・MCPすべてここから生成）
├── src/
│   ├── data/schema.ts              # 4分野・1変数A/B・プロンプト語彙の型定義
│   ├── components/
│   │   ├── SchematicPlate.tsx      # 1変数Before/After切り替えSVG図版
│   │   └── PromptComboBuilder.tsx  # 4軸プロンプト合成ビルダー（Image / Video切替）
│   └── App.tsx                     # Fragmenta姉妹スイッチャー付きメインUI
├── functions/mcp.ts                # Cloudflare Pages Function Stateless HTTP MCP (/mcp)
├── scripts/
│   ├── validate-entries.mjs        # スキーマ・ID一意性チェック
│   ├── emit-agent-artifacts.mjs    # /api/v1/*, /llms.txt, _headers, _routes.json 生成
│   ├── mcp-handler.mjs             # MCP 3ツール実装 (search / get / compose)
│   └── test-mcp.mjs                # MCPエンドツーエンド自動テスト
└── docs/ARCHITECTURE.md            # 設計方針・R2メディア運用ルール・Fragmenta連携仕様
```

## ローカル開発と検証

```bash
npm install
npm run dev          # http://127.0.0.1:3001 (Fragmentaの3000番と競合しない設定)
npm run build        # typecheck + validate + vite build + agent:emit + agent:test-mcp
```

## 重い動画・画像アセットの運用ルール

Gitリポジトリの肥大化と Cloudflare Pages の25MB/ファイル制限を避けるため、`.mp4` / `.mov` / `.blend` / `.psd` などの重いバイナリは `.gitignore` で除外しています。実写・生成動画のA/B比較クリップは **Cloudflare R2 などの外部ストレージに配置し、`data/entries.json` の `mediaUrl` で参照**してください。

## License

MIT License — Copyright (c) 2026 Josh Temple