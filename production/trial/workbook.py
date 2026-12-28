"""Build a blank, macro-free workbook. No respondent files are ever opened."""

import json
from pathlib import Path

import xlsxwriter

out = Path(__file__).resolve().parents[1] / 'out'
data = json.loads((out / 'trial-test/plans.json').read_text())
plans, editions = data['plans'], data['editions']
book = xlsxwriter.Workbook(
    out / 'trial-build/Review.xlsx', {'strings_to_formulas': False, 'strings_to_urls': False}
)
book.set_properties({'title': 'Miramenta 図鑑の試用記録', 'author': 'Miramenta'})
ink, dark, accent, pale, green, rule, amber = (
    '#173134',
    '#133A3C',
    '#075B56',
    '#E3EFEB',
    '#206343',
    '#B5CAC6',
    '#9F361C',
)


def fmt(**kw):
    return book.add_format(
        {'font_name': 'Noto Sans CJK JP', 'font_size': 10, 'font_color': ink, 'valign': 'vcenter'} | kw
    )


hero = fmt(font_size=15, bold=True, bg_color=dark, font_color='#FFFFFF', indent=1)
sub = fmt(font_size=10, bold=True, bg_color=pale, font_color=accent, indent=1, text_wrap=True)
head = fmt(bold=True, bg_color=accent, font_color='#FFFFFF', text_wrap=True, align='center')
desc = fmt(text_wrap=True, bottom=1, bottom_color=rule, indent=1)
label = fmt(bold=True, text_wrap=True, bg_color=pale, font_color=accent, align='left', indent=1)
tag = fmt(font_size=9, align='center', bottom=1, bottom_color=rule)
static = fmt(font_size=10, align='center', bold=True, bg_color='#F0F5F3', bottom=1, bottom_color=rule)
title = fmt(font_size=12, bold=True, font_color=accent, indent=1)
yes = fmt(bg_color='#DCEFE3', font_color=green, bold=True)
no = fmt(bg_color='#FFE9DE', font_color=amber, bold=True)
value = fmt(num_format='0.00#', align='center', bottom=1, bottom_color=rule)
editable = {
    'bg_color': '#FFF5DB',
    'border': 1,
    'border_color': '#E2D3AC',
    'locked': False,
    'align': 'center',
    'text_wrap': True,
}
entry = fmt(**editable)
note = fmt(**(editable | {'align': 'left', 'indent': 1}))
seconds = fmt(**editable, num_format='0.00')


def sheet(name, widths, rows=1):
    s = book.add_worksheet(name)
    s.hide_gridlines(2)
    s.set_tab_color(accent)
    s.set_paper(9)
    s.set_landscape()
    s.fit_to_pages(1, rows)
    s.set_margins(0.3, 0.3, 0.43, 0.48)
    s.set_footer('&LMiramenta　／　記入後は非公開&R&P / &N', {'margin': 0.2})
    s.set_default_row(28)
    s.set_zoom(85)
    for j, w in enumerate(widths):
        s.set_column(j, j, w)
    return s


def start(s, last, heading, message):
    s.merge_range(0, 0, 0, last, heading, hero)
    s.set_row(0, 41)
    s.merge_range(1, 0, 1, last, message, sub)
    s.set_row(1, 36)


def titles(s, row, names):
    s.set_row(row - 1, 34)
    for c, name in enumerate(names):
        s.write(row - 1, c, name, head)


def valid(s, address, options):
    s.data_validation(
        address,
        {
            'validate': 'list',
            'source': options,
            'error_title': '選択肢を確認',
            'error_message': '一覧にある値を選択してください。',
        },
    )


def flag(s, area, word, style):
    s.conditional_format(area, {'type': 'cell', 'criteria': '==', 'value': '"' + word + '"', 'format': style})


summary = sheet('集計', [24, 12, 13, 13, 14, 14, 14, 15, 18])
rows = sheet('試行', [14, 9, 11, 7, 7, 10, 14, 12, 13, 13, 13, 11, 34, 12, 12], 2)
pairs = sheet('照合', [15, 15, 15, 15, 17, 17, 17, 16])
directions = sheet('進め方', [24, 20, 22, 24, 24, 25])
references = sheet('設問', [14, 11, 51, 24, 34, 38])
interview = sheet('聞き取り', [12, 28, 29, 27, 29, 32])
review = sheet('技術確認', [14, 16, 23, 23, 27, 26, 24, 16])
rights = sheet('許可範囲', [15, 24, 25, 19, 18, 19, 18, 15])

start(
    directions,
    5,
    'Miramenta　／　試用調査の手順',
    '記入は黄色のセルだけです。試行の並びは固定です。計算方法は「集計」と同梱のProtocol.pdfにも記載しています。',
)
for r, (key, body) in enumerate(
    [
        (
            '1　参加の確認',
            '目的・保管・削除日・撤回方法を伝えて同意を得てから記入。参加は随時中止できます。録音・撮影は行わず、氏名・連絡先・案件名や許可の原本は記入しません。',
        ),
        (
            '2　使う版',
            'P01〜05は撮影・編集の実務者、N01〜05は初見の方。北は0.2.1、南は0.3.0です。試行表の順に取り組みます。課題文は「設問」と進行台本を参照してください。',
        ),
        (
            '3　計測',
            '同じ端末・表示条件で、未使用のプロファイルを使います。各課題で映画教室、初見は見る練習の入口から開始。読み上げ後の合図から最終回答までの秒数を測ります。',
        ),
        (
            '4　記入',
            'HTMLから移す場合、CSVのG2〜M41を「試行」のG5〜M44へ値のみ貼り付けます。行を並べ替えないでください。メモは240字まで。実務は可・不可、初見はA・B・未答を選びます。',
        ),
        (
            '5　中断と問題',
            '制限は180秒。時間切れは180秒で計上し、中断は欠測とします。重大な問題には再現条件と影響を書き、別の試験で修正を確かめます。N列の「要確認」は集計に入りません。',
        ),
        (
            '6　照合',
            '1人の旧版と新版がそろった課題だけを集計。同数達成の速度比較は両方で達成した人を使います。少人数の傾向です。順序・難度・計時精度の影響を併記します。',
        ),
        (
            '7　聞き取り',
            '2版を試した後、迷った語と判断の根拠を聞きます。「聞き取り」には観察したこと、当人の説明、解釈を分けて入力します。',
        ),
        (
            '8　技術と権利',
            '実機試写や外部の査読は「技術確認」に分けます。「許可範囲」は原本との照合用。空欄は公開不可です。原本は別に保管します。',
        ),
        (
            '9　保管と撤回',
            '記録は手元のみで管理し、公開場所には置きません。撤回時は当該IDの入力欄を全シートで消し、JSON・CSV・印刷物・古い控えも削除。期限到来後は記録を破棄します。',
        ),
    ],
    start=3,
):
    directions.set_row(r, 43)
    directions.write(r, 0, key, label)
    directions.merge_range(r, 1, r, 5, body, desc)
directions.freeze_panes(2, 1)
start(
    rows,
    14,
    '試行　／　40件の入力欄',
    'G〜Mが入力欄。未記入は空欄のままにします。中断も暫定の結果と状況を記入して保存します。「点」は実務0／1、初見0〜3。参加・記録の同意を事前に確認してください。',
)
titles(
    rows,
    4,
    [
        '試行ID',
        'ID',
        '版',
        '順',
        '組',
        '課題',
        '終了',
        '秒',
        '結論／問1',
        '根拠／問2',
        '代案／問3',
        '重さ',
        'メモ　240字まで',
        '有効性',
        '点',
    ],
)
rows.repeat_rows(0, 3)
rows.freeze_panes(4, 6)
rows.set_h_pagebreaks([24])
rows.set_tab_color('#C28C1C')
# Sorting would break the preassigned pair references. Allow inputs only.
rows.protect('', {'select_locked_cells': True, 'select_unlocked_cells': True, 'format_rows': True})
valid(rows, 'G5:G44', ['完了', '時間切れ', '中断'])
valid(rows, 'I5:K34', ['可', '不可'])
valid(rows, 'I35:K44', ['A', 'B', '未答'])
valid(rows, 'L5:L44', ['なし', '軽微', '重大'])
rows.data_validation(
    'H5:H44', {'validate': 'decimal', 'criteria': 'between', 'minimum': 0.01, 'maximum': 180}
)
rows.data_validation('M5:M44', {'validate': 'length', 'criteria': '<=', 'value': 240})
flag(rows, 'N5:N44', '要確認', no)
flag(rows, 'L5:L44', '重大', no)
by_key = {}
for r, p in enumerate(plans, 5):
    prev = p['edition'] == 'previous'
    pro = p['group'] == 'P'
    by_key[(p['task'], p['pid'], prev)] = r
    rows.set_row(r - 1, 36)
    for j, text in enumerate(
        [p['key'], p['pid'], editions[p['edition']]['name'], p['leg'], p['form'], p['code']]
    ):
        rows.write(r - 1, j, text, static if j in [1, 5] else tag)
    for j in range(6, 13):
        rows.write_blank(r - 1, j, None, seconds if j == 7 else note if j == 12 else entry)
    checks = [
        f'OR(G{r}="完了",G{r}="時間切れ",G{r}="中断")',
        f'ISNUMBER(H{r})',
        f'H{r}>0',
        f'H{r}<=180',
        f'ROUND(H{r},2)=H{r}',
        f'OR(G{r}<>"時間切れ",H{r}=180)',
        f'OR(L{r}="なし",L{r}="軽微",AND(L{r}="重大",LEN(TRIM(M{r}))>0))',
        f'LEN(M{r})<=240',
    ]
    for c in 'IJK':
        checks.append(f'OR({c}{r}="可",{c}{r}="不可")' if pro else f'OR({c}{r}="A",{c}{r}="B",{c}{r}="未答")')
    formula = (
        f'=IF(COUNTA(G{r}:M{r})=0,"",IFERROR(IF(AND('
        + ','.join(checks)
        + f'),IF(G{r}="中断","中断","有効"),"要確認"),"要確認"))'
    )
    rows.write_formula('N' + str(r), formula, static, '')
    result = (
        f'IF(AND(G{r}="完了",H{r}<=60,COUNTIF(I{r}:K{r},"可")=3),1,0)'
        if pro
        else '+'.join(f'IF({c}{r}="{ans}",1,0)' for c, ans in zip('IJK', p['criteria'], strict=True))
    )
    rows.write_formula('O' + str(r), f'=IF(N{r}="有効",{result},"")', static, '')

start(
    pairs,
    7,
    '照合　／　1人ずつの差',
    '2版の記録がそろった人の得点と経過秒です。実務の経過秒は両版で達成した人に限ります。差は個人ごとに「新版 − 旧版」。',
)
titles(pairs, 4, ['ID', '課題', '旧版 点', '新版 点', '旧版 秒', '新版 秒', '差 秒', '有効ペア'])
pairs.freeze_panes(4, 2)
pairs.protect()
for i, code in enumerate(['CN-021', 'CN-004', 'CN-015', 'N']):
    for j in range(5):
        r = 5 + i * 5 + j
        pid = ('P' if i < 3 else 'N') + '0' + str(j + 1)
        a, b = [by_key[(i, pid, x)] for x in [True, False]]
        pairs.set_row(r - 1, 22)
        pairs.write('A' + str(r), pid, static)
        pairs.write('B' + str(r), code, tag)
        pairs.write_formula(f'H{r}', f'=IF(AND(試行!N{a}="有効",試行!N{b}="有効"),1,"")', tag, '')
        ok = f'AND(H{r}=1,C{r}=1,D{r}=1)' if i < 3 else f'H{r}=1'
        for c, s, key in [('C', a, 'O'), ('D', b, 'O'), ('E', a, 'H'), ('F', b, 'H')]:
            keep = f'H{r}=1' if key == 'O' else ok
            pairs.write_formula(f'{c}{r}', f'=IF({keep},試行!{key}{s},"")', tag if key == 'O' else value, '')
        pairs.write_formula(f'G{r}', f'=IF(ISNUMBER(E{r}),ROUND(F{r}-E{r},2),"")', value, '')

start(
    summary,
    8,
    'Miramenta　／　図鑑の試用記録　　　0.2.1 → 0.3.0',
    '「進め方」を読み、同意を得てから「試行」の黄色い欄に記入します。最初は空の記録です。両方を試した人だけで判断します。',
)
summary.merge_range('A3:B3', '判定の状態', title)
summary.merge_range('C3:E3', '', static)
summary.write_formula(
    'C3',
    '=IF(COUNTIF(試行!L5:L44,"重大")>0,"重大な問題あり",IF(COUNTIF(I6:I9,"保留")>0,"未集計",IF(COUNTIF(I6:I9,"到達")=4,"試用基準を満たす","要改善")))',
    static,
    '未集計',
)
summary.merge_range('F3:G3', '有効な試行', title)
summary.merge_range('H3:I3', '', static)
summary.write_formula('H3', '=COUNTIF(試行!N5:N44,"有効")&" / 40"', static, '0 / 40')
flag(summary, 'C3', '重大な問題あり', no)
flag(summary, 'C3', '要改善', no)
flag(summary, 'C3', '試用基準を満たす', yes)
titles(summary, 5, ['課題', '有効ペア', '旧版', '新版', '時間の人数', '旧版 秒', '新版 秒', '差 秒', '判断'])
for i, name in enumerate(['レンズと移動', '視線と切り返し', '音の切点', '初見の3問']):
    r = 6 + i
    lo = 5 + i * 5
    hi = lo + 4

    def span(c, lo=lo, hi=hi):
        return f'照合!{c}{lo}:{c}{hi}'

    summary.write(f'A{r}', name, label)
    summary.write_formula(f'B{r}', f'=COUNT({span("H")})', tag, 0)
    for c in 'CD':
        summary.write_formula(f'{c}{r}', f'=IF(B{r}>0,SUM({span(c)}),"")', static, '')
    summary.write_formula(f'E{r}', f'=COUNT({span("G")})', tag, 0)
    for dest, src in [('F', 'E'), ('G', 'F'), ('H', 'G')]:
        summary.write_formula(f'{dest}{r}', f'=IF(E{r}>0,MEDIAN({span(src)}),"")', value, '')
    test = (
        f'AND(D{r}>=4,OR(D{r}>C{r},AND(D{r}=C{r},E{r}>=3,H{r}<0)))'
        if i < 3
        else f'AND(D{r}>=C{r},ROUND(G{r}*100,0)*10<=ROUND(F{r}*100,0)*11)'
    )
    summary.write_formula(f'I{r}', f'=IF(B{r}<5,"保留",IF({test},"到達","要改善"))', static, '保留')
flag(summary, 'I6:I9', '到達', yes)
flag(summary, 'I6:I9', '要改善', no)
for r, (key, info) in enumerate(
    [
        (
            '実務3課題',
            '旧版と新版は60秒以内に結論・根拠・代案がそろった人数。新版が4名以上で旧版を上回るか、同数なら両版達成者3名以上で差の中央値が負。',
        ),
        (
            '初見の3問',
            '旧版と新版は正答数の合計（各15問まで）。正答数が下がらず、3問の所要時間の中央値が旧版の110%以内。',
        ),
        (
            '時間の読み方',
            '実務は両版達成者、初見は有効ペアの所要秒数の中央値。差の列は1人ずつの新版秒−旧版秒の中央値。負の値は新版の方が速かったことを表します。',
        ),
        (
            '保留・重大',
            '課題ごとに5組必要です。中断は保留、時間切れは180秒。重大な問題があれば判定に優先して表示します。原因を調べ、修正後に新しい試行で確認してください。',
        ),
        (
            '結果の範囲',
            '小規模な試用の目安です。課題の難しさ・練習の影響・手動計測の誤差を含みます。実機の検証や専門家による査読は「技術確認」に分けます。',
        ),
    ],
    11,
):
    summary.write(f'A{r}', key, label)
    summary.set_row(r - 1, 49)
    summary.merge_range(f'B{r}:I{r}', info, desc)
summary.protect()
summary.freeze_panes(5, 1)
summary.activate()
start(
    references,
    5,
    '設問　／　観察者用',
    '参加者には課題文だけを伝えます。結論、根拠、代案を別々に記録。初見は1問目から3問目の最初の答えを記録します。',
)
titles(references, 4, ['課題', '組', '課題文', '結論／問1', '根拠／問2', '代案／問3'])
for r, (i, v) in enumerate([(i, v) for i in range(4) for v in (0, 1)], 5):
    p = next(p for p in plans if p['task'] == i and p['variant'] == v)
    references.set_row(r - 1, 110 if i < 3 else 68)
    for j, t in enumerate([p['code'], p['form'], p['prompt'], *p['criteria']]):
        references.write(r - 1, j, t, desc if j > 1 else static)
references.freeze_panes(4, 2)
interview.set_tab_color('#C28C1C')
start(
    interview,
    5,
    '聞き取り　／　観察事実と解釈を分ける',
    '両版を試し終えた後に聞きます。個人が特定される情報は残しません。この記録は引用や転載の同意を兼ねません。',
)
titles(
    interview,
    4,
    [
        'ID',
        '最初に見た箇所',
        '迷った用語・操作',
        '判断に使った根拠',
        '本人の説明の要旨',
        '観察者の解釈・次の確認',
    ],
)
for r, pid in enumerate(dict.fromkeys(p['pid'] for p in plans), 5):
    interview.set_row(r - 1, 59)
    interview.write(f'A{r}', pid, static)
    for j in range(1, 6):
        interview.write_blank(r - 1, j, None, note)
interview.freeze_panes(4, 1)
start(
    review,
    7,
    '技術確認　／　実測・外部査読',
    '計算、CGの照合、実機試写、第三者による指摘を区別します。推測で実測や確認済みを埋めず、使った版と資料を残してください。',
)
titles(
    review,
    4,
    [
        '技法ID・版',
        '区分',
        '条件と単位',
        '対象・資料ID',
        '結果・測定値',
        '差と理由・反例',
        '修正・再検査',
        '状態',
    ],
)
start(
    rights,
    7,
    '許可範囲　／　記録と原本を照合するための控え',
    '原本は別に保管します。許可を特定できない場合、記入がない場合や期限が切れた場合は非公開。撤回時の削除対象も確認してください。',
)
titles(
    rights,
    4,
    [
        '照合ID',
        '素材・発言の種類',
        '利用目的と範囲',
        '掲載媒体',
        '期限',
        '第三者の権利',
        '撤回確認日',
        '可否',
    ],
)
for s in (review, rights):
    s.set_tab_color('#C28C1C')
    s.freeze_panes(4, 1)
    for r in range(4, 16):
        s.set_row(r, 49)
        for j in range(8):
            s.write_blank(r, j, None, note)
valid(review, 'B5:B16', ['計算', 'CG照合', '実機試写', '実物比較', '外部査読'])
valid(review, 'H5:H16', ['未確認', '要修正', '再検査待ち', '確認済み'])
valid(rights, 'H5:H16', ['未確認', '非公開', '条件付き', '許可済み', '撤回'])
for word in ['未確認', '非公開', '撤回']:
    flag(rights, 'H5:H16', word, no)
book.close()
