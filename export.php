<?php
/**
 * Grace Office — Native Pure-PHP Exporter (.pdf, .docx, .xlsx, .pptx)
 * Zero external packages or extensions needed!
 */
declare(strict_types=1);

require_once __DIR__ . '/includes/store.php';
require_once __DIR__ . '/includes/export_helpers.php';

$user = grace_current_user();
if (!$user) {
    http_response_code(401);
    echo 'Authentication required.';
    exit;
}

$raw = $_POST['payload'] ?? '';
$data = json_decode($raw, true);
if (!is_array($data)) {
    http_response_code(400);
    echo 'Invalid export payload.';
    exit;
}

$format = strtolower((string)($data['format'] ?? 'pdf'));
$module = (string)($data['module'] ?? 'docs');
$title = trim((string)($data['title'] ?? 'grace-office-file'));
$content = is_array($data['content'] ?? null) ? $data['content'] : [];
$paper = strtolower((string)($data['paperSize'] ?? 'a4'));
$orientation = strtolower((string)($data['orientation'] ?? ($module === 'slides' ? 'landscape' : 'portrait')));
$isColor = strtolower((string)($data['colorMode'] ?? 'bw')) === 'color';
$accentHex = (string)($data['accentColor'] ?? '#6d28d9');
$contacts = is_array($data['contacts'] ?? null) ? $data['contacts'] : [];

$slug = preg_replace('/[^a-z0-9-_]+/i', '-', strtolower($title)) ?: 'grace-office-file';

function grace_plain_lines_from_html(string $html): array {
    $lines = [];
    $norm = preg_replace('/<\/(h[1-6]|p|li|tr|div)>/i', "\n", $html);
    $norm = preg_replace('/<br\s*\/?>/i', "\n", $norm);
    $norm = preg_replace('/<li[^>]*>/i', '• ', $norm);
    $norm = preg_replace('/<\/t[hd]>/i', ' | ', $norm);
    $text = html_entity_decode(strip_tags($norm), ENT_QUOTES, 'UTF-8');
    foreach (explode("\n", $text) as $ln) {
        $t = trim(preg_replace('/\s+/', ' ', $ln), " \t|");
        if ($t !== '') $lines[] = $t;
    }
    return $lines;
}

// --------------------------------------------------
// PDF EXPORT (Default: A4 + Black & White!)
// --------------------------------------------------
if ($format === 'pdf') {
    $pdf = new GraceSimplePdf($paper, $orientation, $isColor, $accentHex);
    $pdf->writeHeading($title, 16);

    if ($module === 'docs') {
        $pages = (isset($content['pages']) && is_array($content['pages']) && count($content['pages']) > 0)
            ? $content['pages']
            : [['title' => 'Page 1', 'html' => (string)($content['html'] ?? '')]];
        $multi = count($pages) > 1;
        foreach ($pages as $pi => $pg) {
            if ($pi > 0) $pdf->addPage();
            if ($multi) {
                $pgTitle = trim((string)($pg['title'] ?? ('Page ' . ($pi + 1))));
                $pdf->writeHeading($pgTitle, 12.5);
            }
            $lines = grace_plain_lines_from_html((string)($pg['html'] ?? ''));
            foreach ($lines as $ln) {
                $pdf->writeLine($ln, 9.8, false, [0, 0, 0], 3);
            }
        }
    } elseif ($module === 'sheets') {
        $sheets = (isset($content['sheets']) && is_array($content['sheets']) && count($content['sheets']) > 0)
            ? $content['sheets']
            : [['title' => 'Sheet 1', 'columns' => $content['columns'] ?? [], 'evalRows' => $content['evalRows'] ?? ($content['rows'] ?? [])]];
        $multi = count($sheets) > 1;
        foreach ($sheets as $si => $sh) {
            if ($si > 0) $pdf->addPage();
            if ($multi) {
                $pdf->writeHeading(trim((string)($sh['title'] ?? ('Sheet ' . ($si + 1)))), 12.5);
            }
            $cols = $sh['columns'] ?? [];
            $rows = $sh['evalRows'] ?? ($sh['rows'] ?? []);
            $pdf->drawTable($cols, $rows);
        }
    } elseif ($module === 'slides') {
        $slides = $content['slides'] ?? [];
        foreach ($slides as $i => $s) {
            if ($i > 0) $pdf->addPage();
            $pdf->writeHeading('Slide ' . ($i + 1) . ': ' . ($s['title'] ?? 'Untitled'), 16);
            if (!empty($s['subtitle'])) $pdf->writeLine((string)$s['subtitle'], 11, false, [0, 0, 0], 6);
            if (!empty($s['kpi']) && is_array($s['kpi'])) {
                $kpiText = implode('   |   ', array_map(fn($k) => ($k['label'] ?? '') . ': ' . ($k['value'] ?? ''), $s['kpi']));
                $pdf->writeLine($kpiText, 10.5, true, [0, 0, 0], 6);
            }
            foreach (($s['bullets'] ?? []) as $b) {
                if (trim((string)$b) !== '') $pdf->writeLine('• ' . $b, 10.5, false, [0, 0, 0], 4);
            }
            if (!empty($s['footer'])) {
                $pdf->drawRule();
                $pdf->writeLine((string)$s['footer'], 8.5, false, [0, 0, 0], 0);
            }
        }
    } else {
        $cat = strtoupper((string)($content['category'] ?? 'GENERAL'));
        $prio = strtoupper((string)($content['priority'] ?? 'NORMAL'));
        $due = !empty($content['dueDate']) ? '   |   Due: ' . $content['dueDate'] : '';
        $pin = !empty($content['pinned']) ? '   |   PINNED' : '';
        $pdf->writeLine("Category: $cat   |   Priority: $prio$due$pin", 9.5, true, [0, 0, 0], 4);
        if (!empty($content['summary'])) $pdf->writeLine((string)$content['summary'], 10, false, [0, 0, 0], 6);

        $items = is_array($content['items'] ?? null) ? $content['items'] : [];
        if ($items) {
            $doneCnt = count(array_filter($items, fn($it) => is_array($it) ? !empty($it['done']) : false));
            $pdf->writeHeading("Checklist ($doneCnt / " . count($items) . ' completed)', 12);
            foreach ($items as $it) {
                $done = is_array($it) && !empty($it['done']);
                $txt = is_array($it) ? (string)($it['text'] ?? '') : (string)$it;
                if (trim($txt) === '') continue;
                $box = $done ? '[x]' : '[ ]';
                $pdf->writeLine("$box  $txt", 10, !$done, [0, 0, 0], 3.5);
            }
        }
        if (!empty($content['notes'])) {
            $pdf->writeHeading('Notes & Details', 11.5);
            $pdf->writeLine((string)$content['notes'], 9.6, false, [0, 0, 0], 4);
        }
    }

    $bin = $pdf->output();
    header('Content-Type: application/pdf');
    header("Content-Disposition: attachment; filename=\"{$slug}.pdf\"");
    header('Content-Length: ' . strlen($bin));
    echo $bin;
    exit;
}

// --------------------------------------------------
// DOCX EXPORT (Pure-PHP OOXML Word)
// --------------------------------------------------
if ($format === 'docx') {
    $pages = (isset($content['pages']) && is_array($content['pages']) && count($content['pages']) > 0)
        ? $content['pages']
        : [['title' => 'Page 1', 'html' => (string)($content['html'] ?? '')]];
    $multi = count($pages) > 1;
    $paras = '<w:p><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t xml:space="preserve">' . grace_xml_esc($title) . '</w:t></w:r></w:p>';
    foreach ($pages as $pi => $pg) {
        if ($pi > 0) {
            $paras .= '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
        }
        if ($multi) {
            $pgTitle = trim((string)($pg['title'] ?? ('Page ' . ($pi + 1))));
            $paras .= '<w:p><w:r><w:rPr><w:b/><w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">' . grace_xml_esc($pgTitle) . '</w:t></w:r></w:p>';
        }
        $lines = grace_plain_lines_from_html((string)($pg['html'] ?? ''));
        foreach ($lines as $ln) {
            $paras .= '<w:p><w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' . grace_xml_esc($ln) . '</w:t></w:r></w:p>';
        }
    }
    $zip = new GraceSimpleZip();
    $zip->addFile('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    $zip->addFile('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    $zip->addFile('word/document.xml', '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' . $paras . '<w:sectPr/></w:body></w:document>');
    $bin = $zip->build();
    header('Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    header("Content-Disposition: attachment; filename=\"{$slug}.docx\"");
    header('Content-Length: ' . strlen($bin));
    echo $bin;
    exit;
}

// --------------------------------------------------
// XLSX EXPORT (Pure-PHP OOXML Excel)
// --------------------------------------------------
if ($format === 'xlsx') {
    $sheets = (isset($content['sheets']) && is_array($content['sheets']) && count($content['sheets']) > 0)
        ? $content['sheets']
        : [['title' => 'Sheet1', 'columns' => $content['columns'] ?? [], 'evalRows' => $content['evalRows'] ?? ($content['rows'] ?? [])]];

    $zip = new GraceSimpleZip();
    $ctOverrides = '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>';
    $wbSheets = '';
    $wbRels = '';
    $usedNames = [];

    foreach ($sheets as $si => $sh) {
        $n = $si + 1;
        $rid = 'rId' . $n;
        $rawName = trim((string)($sh['title'] ?? ('Sheet' . $n)));
        $safeName = preg_replace('/[\\\\\\/\\?\\*\\[\\]:]/', ' ', $rawName);
        $safeName = trim(substr($safeName !== '' ? $safeName : ('Sheet' . $n), 0, 28));
        $finalName = $safeName;
        $dup = 2;
        while (in_array(strtolower($finalName), $usedNames, true)) {
            $finalName = substr($safeName, 0, 25) . ' ' . $dup++;
        }
        $usedNames[] = strtolower($finalName);

        $cols = $sh['columns'] ?? [];
        $rows = $sh['evalRows'] ?? ($sh['rows'] ?? []);
        $all = array_merge([$cols], $rows);
        $sheetRows = '';
        foreach ($all as $rIdx => $row) {
            $rn = $rIdx + 1;
            $cells = '';
            foreach ($row as $cIdx => $val) {
                $colLtr = '';
                $ci = $cIdx;
                while ($ci >= 0) {
                    $colLtr = chr(65 + ($ci % 26)) . $colLtr;
                    $ci = intdiv($ci, 26) - 1;
                }
                $colRef = $colLtr . $rn;
                $strVal = (string)$val;
                $numClean = str_replace([',', '$'], '', trim($strVal));
                if ($rIdx > 0 && $numClean !== '' && is_numeric($numClean) && !preg_match('/^0\d+/', $numClean)) {
                    $cells .= "<c r=\"$colRef\"><v>$numClean</v></c>";
                } else {
                    $cells .= '<c r="' . $colRef . '" t="inlineStr"><is><t>' . grace_xml_esc($strVal) . '</t></is></c>';
                }
            }
            $sheetRows .= "<row r=\"$rn\">$cells</row>";
        }

        $ctOverrides .= "<Override PartName=\"/xl/worksheets/sheet{$n}.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>";
        $wbSheets .= '<sheet name="' . grace_xml_esc($finalName) . "\" sheetId=\"$n\" r:id=\"$rid\"/>";
        $wbRels .= "<Relationship Id=\"$rid\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet{$n}.xml\"/>";
        $zip->addFile("xl/worksheets/sheet{$n}.xml", '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' . $sheetRows . '</sheetData></worksheet>');
    }

    $zip->addFile('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' . $ctOverrides . '</Types>');
    $zip->addFile('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    $zip->addFile('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' . $wbSheets . '</sheets></workbook>');
    $zip->addFile('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' . $wbRels . '</Relationships>');
    $bin = $zip->build();
    header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    header("Content-Disposition: attachment; filename=\"{$slug}.xlsx\"");
    header('Content-Length: ' . strlen($bin));
    echo $bin;
    exit;
}

// --------------------------------------------------
// PPTX EXPORT (Pure-PHP OOXML PowerPoint)
// --------------------------------------------------
if ($format === 'pptx') {
    $slides = $content['slides'] ?? [];
    if (!$slides) $slides = [['title' => $title, 'subtitle' => '', 'bullets' => []]];
    $zip = new GraceSimpleZip();
    $ctOverrides = '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>';
    $presRels = '';
    $sldIds = '';

    foreach ($slides as $i => $s) {
        $n = $i + 1;
        $rid = 'rId' . $n;
        $ctOverrides .= "<Override PartName=\"/ppt/slides/slide{$n}.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.presentationml.slide+xml\"/>";
        $presRels .= "<Relationship Id=\"{$rid}\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide\" Target=\"slides/slide{$n}.xml\"/>";
        $sldIds .= '<p:sldId id="' . (255 + $n) . "\" r:id=\"{$rid}\"/>";

        $bodyText = array_merge([(string)($s['subtitle'] ?? '')], array_map(fn($b) => '• ' . $b, $s['bullets'] ?? []));
        $pXml = '';
        foreach ($bodyText as $bt) {
            if (trim($bt) === '') continue;
            $pXml .= '<a:p><a:r><a:rPr sz="1600"/><a:t>' . grace_xml_esc($bt) . '</a:t></a:r></a:p>';
        }
        $slideXml = '<?xml version="1.0" encoding="UTF-8"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>'
            . '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="365760"/><a:ext cx="8229600" cy="700000"/></a:xfrm><a:prstGeom prst="rect"/></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr b="1" sz="2800"><a:solidFill><a:srgbClr val="6D28D9"/></a:solidFill></a:rPr><a:t>' . grace_xml_esc((string)($s['title'] ?? "Slide $n")) . '</a:t></a:r></a:p></p:txBody></p:sp>'
            . '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Body"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="1300000"/><a:ext cx="8229600" cy="3400000"/></a:xfrm><a:prstGeom prst="rect"/></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/>' . ($pXml ?: '<a:p/>') . '</p:txBody></p:sp>'
            . '</p:spTree></p:cSld></p:sld>';
        $zip->addFile("ppt/slides/slide{$n}.xml", $slideXml);
    }

    $zip->addFile('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' . $ctOverrides . '</Types>');
    $zip->addFile('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/></Relationships>');
    $zip->addFile('ppt/presentation.xml', '<?xml version="1.0" encoding="UTF-8"?><p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldIdLst>' . $sldIds . '</p:sldIdLst><p:sldSz cx="9144000" cy="5143500"/></p:presentation>');
    $zip->addFile('ppt/_rels/presentation.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' . $presRels . '</Relationships>');
    $bin = $zip->build();
    header('Content-Type: application/vnd.openxmlformats-officedocument.presentationml.presentation');
    header("Content-Disposition: attachment; filename=\"{$slug}.pptx\"");
    header('Content-Length: ' . strlen($bin));
    echo $bin;
    exit;
}

http_response_code(400);
echo 'Unsupported format.';
