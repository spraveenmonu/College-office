<?php
/**
 * Grace Office — Zero-Dependency Pure-PHP ZIP & PDF 1.4 Writers
 * Enables real .docx, .xlsx, .pptx, and A4 .pdf downloads without Composer or ext-zip!
 */

class GraceSimpleZip {
    private array $files = [];

    public function addFile(string $name, string $data): void {
        $this->files[] = ['name' => str_replace('\\', '/', $name), 'data' => $data];
    }

    public function build(): string {
        $out = '';
        $central = '';
        $offset = 0;

        foreach ($this->files as $f) {
            $name = $f['name'];
            $data = $f['data'];
            $nameLen = strlen($name);
            $len = strlen($data);
            $crc = crc32($data);
            if ($crc < 0) $crc += 4294967296;

            // Local file header (STORE method 0 — universally valid OOXML ZIP)
            $local = pack('VvvvvvVVVvv',
                0x04034b50, 20, 0, 0, 0, 0, $crc, $len, $len, $nameLen, 0
            ) . $name . $data;
            $out .= $local;

            // Central directory header
            $central .= pack('VvvvvvvVVVvvvvvVV',
                0x02014b50, 20, 20, 0, 0, 0, 0, $crc, $len, $len,
                $nameLen, 0, 0, 0, 0, 0, $offset
            ) . $name;

            $offset += strlen($local);
        }

        $count = count($this->files);
        $cdSize = strlen($central);
        $eocd = pack('VvvvvVVv',
            0x06054b50, 0, 0, $count, $count, $cdSize, $offset, 0
        );

        return $out . $central . $eocd;
    }
}

class GraceSimplePdf {
    private float $pageW;
    private float $pageH;
    private float $margin = 40.0;
    private float $y;
    private array $pages = [];
    private int $cur = -1;
    private string $paper;
    private bool $isColor;
    private array $accent;

    public function __construct(string $paper = 'a4', string $orientation = 'portrait', bool $isColor = false, string $accentHex = '#6d28d9') {
        $sizes = [
            'a4' => [595.28, 841.89],
            'letter' => [612.0, 792.0],
            'legal' => [612.0, 1008.0],
        ];
        [$w, $h] = $sizes[strtolower($paper)] ?? $sizes['a4'];
        if ($orientation === 'landscape') {
            $this->pageW = $h;
            $this->pageH = $w;
        } else {
            $this->pageW = $w;
            $this->pageH = $h;
        }
        $this->paper = strtoupper($paper);
        $this->isColor = $isColor;
        $this->accent = $isColor ? self::hexToRgb($accentHex) : [0.0, 0.0, 0.0];
        $this->addPage();
    }

    private static function hexToRgb(string $hex): array {
        $c = ltrim($hex, '#');
        if (strlen($c) === 3) $c = $c[0].$c[0].$c[1].$c[1].$c[2].$c[2];
        if (strlen($c) !== 6) return [0.427, 0.157, 0.851];
        return [hexdec(substr($c, 0, 2)) / 255, hexdec(substr($c, 2, 2)) / 255, hexdec(substr($c, 4, 2)) / 255];
    }

    private function esc(string $text): string {
        $clean = iconv('UTF-8', 'windows-1252//TRANSLIT//IGNORE', $text);
        if ($clean === false) $clean = preg_replace('/[^\x20-\x7E]/', ' ', $text);
        return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $clean);
    }

    public function addPage(): void {
        $this->cur++;
        $this->pages[$this->cur] = "1 1 1 rg 0 0 {$this->pageW} {$this->pageH} re f\n"; // Pure WHITE page always!
        $this->y = $this->pageH - $this->margin;
        // Top rule
        [$r, $g, $b] = $this->accent;
        $lw = $this->isColor ? 2.0 : 1.0;
        $this->pages[$this->cur] .= sprintf("%.3F %.3F %.3F RG %.2F w %.2F %.2F m %.2F %.2F l S\n", $r, $g, $b, $lw, $this->margin, $this->y, $this->pageW - $this->margin, $this->y);
        $this->y -= 16;
    }

    private function ensure(float $needed): void {
        if ($this->y - $needed < $this->margin + 18) {
            $this->addPage();
        }
    }

    public function writeLine(string $text, float $size = 10, bool $bold = false, ?array $rgb = null, float $gap = 4): void {
        $text = trim(preg_replace('/\s+/', ' ', $text));
        if ($text === '') return;
        $font = $bold ? '/F2' : '/F1';
        [$r, $g, $b] = $rgb ?? [0.0, 0.0, 0.0];
        $maxChars = max(18, (int)(($this->pageW - $this->margin * 2) / ($size * 0.52)));
        $wrapped = explode("\n", wordwrap($text, $maxChars, "\n", true));
        $lineH = $size * 1.38;

        foreach ($wrapped as $ln) {
            $this->ensure($lineH);
            $esc = $this->esc($ln);
            $this->pages[$this->cur] .= sprintf("BT %s %.2F Tf %.3F %.3F %.3F rg %.2F %.2F Td (%s) Tj ET\n", $font, $size, $r, $g, $b, $this->margin, $this->y - $size, $esc);
            $this->y -= $lineH;
        }
        $this->y -= $gap;
    }

    public function writeHeading(string $text, float $size = 14): void {
        $this->writeLine($text, $size, true, $this->accent, 6);
    }

    public function drawRule(): void {
        $this->ensure(10);
        $this->pages[$this->cur] .= sprintf("0 0 0 RG 0.5 w %.2F %.2F m %.2F %.2F l S\n", $this->margin, $this->y, $this->pageW - $this->margin, $this->y);
        $this->y -= 10;
    }

    public function drawTable(array $headers, array $rows): void {
        $cols = count($headers);
        if ($cols === 0) return;
        $tableW = $this->pageW - $this->margin * 2;
        $colW = $tableW / $cols;
        $rowH = 19.0;

        $drawHdr = function () use ($headers, $colW, $rowH) {
            $this->ensure($rowH + 4);
            [$r, $g, $b] = $this->accent;
            if ($this->isColor) {
                $this->pages[$this->cur] .= sprintf("%.3F %.3F %.3F rg ", $r, $g, $b);
            } else {
                $this->pages[$this->cur] .= "0.94 0.94 0.94 rg ";
            }
            $this->pages[$this->cur] .= sprintf("%.2F %.2F %.2F %.2F re f\n", $this->margin, $this->y - $rowH, $colW * count($headers), $rowH);
            $this->pages[$this->cur] .= "0 0 0 RG 0.5 w\n";
            foreach ($headers as $ci => $h) {
                $x = $this->margin + $ci * $colW;
                $this->pages[$this->cur] .= sprintf("%.2F %.2F %.2F %.2F re S\n", $x, $this->y - $rowH, $colW, $rowH);
                $txt = $this->esc(substr((string)$h, 0, max(6, (int)($colW / 5.2))));
                $tr = $this->isColor ? "1 1 1 rg" : "0 0 0 rg";
                $this->pages[$this->cur] .= sprintf("BT /F2 8 Tf %s %.2F %.2F Td (%s) Tj ET\n", $tr, $x + 4, $this->y - 12.5, $txt);
            }
            $this->y -= $rowH;
        };

        $drawHdr();
        foreach ($rows as $row) {
            if ($this->y - $rowH < $this->margin + 18) {
                $this->addPage();
                $drawHdr();
            }
            $this->pages[$this->cur] .= "0 0 0 RG 0.4 w 1 1 1 rg\n";
            foreach ($headers as $ci => $_) {
                $x = $this->margin + $ci * $colW;
                $this->pages[$this->cur] .= sprintf("%.2F %.2F %.2F %.2F re S\n", $x, $this->y - $rowH, $colW, $rowH);
                $val = (string)($row[$ci] ?? '');
                $txt = $this->esc(substr($val, 0, max(6, (int)($colW / 4.8))));
                $this->pages[$this->cur] .= sprintf("BT /F1 7.8 Tf 0 0 0 rg %.2F %.2F Td (%s) Tj ET\n", $x + 4, $this->y - 12.5, $txt);
            }
            $this->y -= $rowH;
        }
        $this->y -= 10;
    }

    public function output(): string {
        $total = count($this->pages);
        $modeLabel = $this->isColor ? 'Color' : 'Black & White';
        foreach ($this->pages as $i => &$content) {
            $p = $i + 1;
            $left = $this->esc("Grace Office - {$this->paper} ($modeLabel)");
            $right = $this->esc("Page $p of $total");
            $content .= sprintf("BT /F1 7.8 Tf 0 0 0 rg %.2F 18 Td (%s) Tj ET\n", $this->margin, $left);
            $content .= sprintf("BT /F1 7.8 Tf 0 0 0 rg %.2F 18 Td (%s) Tj ET\n", $this->pageW - $this->margin - 52, $right);
        }
        unset($content);

        // Assemble PDF 1.4 objects
        $objs = [];
        $objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        $kids = [];
        $nextObj = 5;
        $pageObjs = [];
        foreach ($this->pages as $stream) {
            $pId = $nextObj++;
            $cId = $nextObj++;
            $kids[] = "$pId 0 R";
            $len = strlen($stream);
            $pageObjs[$pId] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {$this->pageW} {$this->pageH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents $cId 0 R >>";
            $pageObjs[$cId] = "<< /Length $len >>\nstream\n{$stream}endstream";
        }
        $objs[2] = '<< /Type /Pages /Kids [' . implode(' ', $kids) . "] /Count $total >>";
        $objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
        $objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        foreach ($pageObjs as $id => $body) $objs[$id] = $body;

        $pdf = "%PDF-1.4\n";
        $offsets = [0];
        ksort($objs);
        foreach ($objs as $id => $body) {
            $offsets[$id] = strlen($pdf);
            $pdf .= "$id 0 obj\n$body\nendobj\n";
        }
        $xrefPos = strlen($pdf);
        $count = count($objs) + 1;
        $pdf .= "xref\n0 $count\n0000000000 65535 f \n";
        for ($i = 1; $i < $count; $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }
        $pdf .= "trailer\n<< /Size $count /Root 1 0 R >>\nstartxref\n$xrefPos\n%%EOF";
        return $pdf;
    }
}

function grace_xml_esc(string $s): string {
    return htmlspecialchars($s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
}
