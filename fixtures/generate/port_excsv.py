#!/usr/bin/env python3
"""One-time port of the ExCSV 0.6 plain fixture corpus to Text Tables 0.1.

Not part of the standard. Usage:
    port_excsv.py <path-to-excsv/fixtures> <path-to-texttables/fixtures>
Writes text/valid, text/invalid and generate/port.yaml (manifest entries for hand review).
"""
import re
import sys
import shutil
import pathlib
import yaml

SRC = pathlib.Path(sys.argv[1])
DST = pathlib.Path(sys.argv[2])
BOM = '﻿'

# (old id, new slug, spec anchors). List order defines the new numbers.
VALID = [
    ('003_tab_delim', 'delim_tab', ['first-line#delim']),
    ('004_pipe_quote_none', 'delim_pipe_quote_none', ['first-line#delim', 'first-line#quote']),
    ('024_semicolon_delim', 'delim_semicolon', ['first-line#delim']),
    ('025_custom_delim_at', 'delim_literal', ['first-line#delim']),
    ('017_quoted_embedded_delim_and_quote', 'quote_double_embedded', ['first-line#quote', 'file-structure#data-section']),
    ('026_quote_single', 'quote_single', ['first-line#quote']),
    ('005_null_marker_na', 'null_marker_na', ['first-line#null']),
    ('028_null_empty_marker', 'null_empty_marker', ['first-line#null']),
    ('018_all_null_row', 'all_null_row', ['file-structure#data-section']),
    ('006_header0_with_index_columns', 'header0_index_columns', ['first-line#header', 'columns#binding-to-data']),
    ('016_unicode_data', 'unicode_data', ['file-structure#encoding']),
    ('022_crlf_line_endings', 'crlf_line_endings', ['file-structure#line-endings']),
    ('023_utf8_bom_start', 'utf8_bom', ['file-structure#encoding']),
    ('046_encoding_mismatch', 'encoding_mismatch_bom', ['file-structure#encoding']),
    ('064_encoding_unsupported', 'encoding_unknown', ['file-structure#encoding']),
    ('007_human_comments_anywhere', 'comments_anywhere', ['lines#comments']),
    ('056_unknown_version', 'version_unknown', ['first-line#texttables']),
    ('047_rows_mismatch', 'rows_mismatch_more_declared', ['tables#rows', 'file-structure#count-mismatch-and-recovery']),
    ('067_columns_mismatch', 'columns_mismatch', ['tables#columns']),
    ('037_sidecar_csv_sibling', 'reference_csv', ['tables#reference--external-data']),
    ('049_sidecar_reference_not_found', 'reference_not_found', ['tables#reference--external-data']),
    ('008_meta_duplicate_last_wins', 'meta_duplicate', ['metadata']),
    ('029_meta_empty_value', 'meta_flag_empty', ['metadata']),
    ('066_meta_custom_keys', 'meta_custom_keys', ['metadata']),
    ('009_column_minimal', 'column_minimal', ['columns']),
    ('010_column_full_attributes', 'column_full_attributes', ['columns#attributes']),
    ('030_column_partial_schema', 'column_partial_schema', ['columns#binding-to-data']),
    ('094_column_order_by_name', 'column_order_by_name', ['columns#binding-to-data']),
    ('043_column_title_header_mismatch', 'column_title_header_mismatch', ['columns#binding-to-data']),
    ('044_column_name_header_mismatch', 'column_name_header_mismatch', ['columns#binding-to-data']),
    ('057_column_unknown_attribute', 'column_unknown_attribute', ['columns#attributes']),
    ('058_duplicate_column', 'column_duplicate', ['columns#binding-to-data']),
    ('055_column_count_mismatch', 'column_count_mismatch', ['columns#binding-to-data']),
    ('054_default_with_nulls', 'default_with_nulls', ['columns#null-default-required']),
    ('068_compute_basic', 'computed_virtual', ['columns#computed-columns-formula']),
    ('069_compute_materialized', 'computed_materialized', ['columns#computed-columns-formula']),
    ('070_compute_case_coalesce', 'computed_case_coalesce', ['columns#formula-language']),
    ('011_aggregations_standard', 'agg_standard', ['aggregates#standard-aggregates']),
    ('031_agg_empty_positions', 'agg_empty_positions', ['aggregates#syntax']),
    ('041_agg_arity_too_few', 'agg_arity_too_few', ['aggregates#syntax']),
    ('042_agg_arity_too_many', 'agg_arity_mismatch', ['aggregates#syntax']),
    ('059_agg_type_incompatible', 'agg_type_mismatch', ['aggregates#standard-aggregates']),
    ('012_sql_multi_dialect', 'sql_multi_dialect', ['sql#syntax', 'sql#dialects']),
    ('032_sql_ddl_order_chain', 'sql_order_chain', ['sql#binding-and-order']),
    ('060_sql_unknown_dialect', 'sql_unknown_dialect', ['sql#dialects']),
    ('061_sql_versioned', 'sql_versioned', ['sql#matching-a-target-dialect']),
    ('062_sql_no_match', 'sql_no_match', ['sql#matching-a-target-dialect']),
    ('071_chart_bar', 'chart_bar', ['charts']),
    ('072_chart_arc_multiple', 'chart_arc_multiple', ['charts']),
    ('073_chart_all_marks', 'chart_all_marks', ['charts#type--mark']),
    ('074_chart_vega_escape', 'chart_vega', ['charts#syntax']),
    ('075_chart_unknown_type_warn', 'chart_unknown_type', ['charts#type--mark']),
    ('076_chart_unknown_channel_warn', 'chart_unknown_channel', ['charts#channels']),
    ('077_chart_duplicate_name_warn', 'chart_duplicate_name', ['charts#required-attributes']),
    ('078_note_levels', 'note_levels', ['notes#note']),
    ('079_note_key_anchor', 'note_key_anchor', ['notes#the-id-column']),
    ('080_note_key_unique_fallback', 'note_key_unique_fallback', ['notes#the-id-column']),
    ('081_note_unresolved_warn', 'note_unresolved', ['notes#resolution']),
    ('082_note_key_no_id_column', 'note_key_no_id_column', ['notes#the-id-column']),
    ('083_note_header0_index', 'note_header0_index', ['notes#addressing']),
    ('084_link_template', 'link_template', ['notes#link-on-column']),
    ('085_link_value_is_url', 'link_value_is_url', ['notes#link-on-column']),
    ('086_link_encoding_and_escape', 'link_encoding', ['notes#link-on-column']),
    ('087_link_header0_index', 'link_header0_index', ['notes#link-on-column']),
    ('088_link_cell_override', 'link_cell_override', ['notes#link']),
    ('089_link_template_warns', 'link_template_warns', ['notes#link-on-column']),
    ('090_link_unsafe_scheme', 'link_unsafe_scheme', ['notes#safety']),
    ('091_link_duplicate_unresolved', 'link_duplicate_unresolved', ['notes#link', 'notes#resolution']),
    ('093_sidecar_notes', 'notes_on_reference_table', ['notes#resolution', 'tables#reference--external-data']),
]
INVALID = [
    ('002_header_malformed_token_no_equals', 'kv_no_equals', ['first-line#tokens']),
    ('003_header_unquoted_value_with_spaces', 'kv_unquoted_spaces', ['first-line#tokens']),
    ('004_header_unclosed_quote', 'kv_unclosed_quote', ['first-line#tokens']),
    ('018_header_value_invalid', 'value_invalid_header', ['first-line#header']),
    ('020_header_empty_delim_value', 'value_invalid_empty_delim', ['first-line#delim']),
    ('034_header_missing_rows', 'table_missing_rows', ['tables#rows']),
    ('005_column_missing_name_header1', 'column_missing_name', ['columns#binding-to-data']),
    ('006_column_missing_index_header0', 'column_missing_index', ['columns#binding-to-data']),
    ('008_column_unparseable_attribute', 'column_malformed_attribute', ['columns#attributes']),
    ('013_data_row_too_few_fields', 'record_too_few_fields', ['file-structure#data-section']),
    ('014_data_row_too_many_fields', 'record_too_many_fields', ['file-structure#data-section']),
    ('015_quote_none_contains_delimiter', 'quote_none_delimiter_in_value', ['file-structure#data-section']),
    ('023_quoted_value_raw_newline', 'quoted_value_raw_newline', ['file-structure#data-section']),
    ('024_invalid_utf8_byte_sequence', 'encoding_invalid_bytes', ['file-structure#encoding']),
    ('027_sidecar_has_data_section', 'data_in_reference_table', ['tables#reference--external-data']),
    ('033_sidecar_reference_escapes_dir', 'reference_escapes_dir', ['tables#reference--external-data']),
    ('035_compute_references_computed', 'formula_references_computed', ['columns#dependencies']),
    ('036_compute_unknown_ref', 'formula_unknown_reference', ['columns#dependencies']),
    ('037_compute_index_forbidden', 'formula_index_forbidden', ['columns#computed-columns-formula']),
    ('038_compute_materialized_mismatch', 'computed_materialized_mismatch', ['columns#computed-columns-formula']),
    ('039_compute_requires_header', 'formula_requires_header', ['columns#computed-columns-formula']),
    ('040_chart_unknown_column', 'chart_unknown_column', ['charts#channels']),
    ('041_chart_missing_required_channel', 'chart_missing_required_channel', ['charts#type--mark']),
    ('042_chart_vega_invalid_json', 'chart_vega_invalid_json', ['charts#syntax']),
    ('043_chart_missing_name', 'chart_missing_name', ['charts#required-attributes']),
    ('044_chart_missing_type', 'chart_missing_type', ['charts#required-attributes']),
    ('045_note_missing_text', 'note_missing_text', ['notes#note']),
    ('046_note_row_and_key', 'note_row_and_key', ['notes#addressing']),
    ('047_note_malformed', 'note_malformed', ['notes#syntax']),
    ('048_link_missing_href', 'link_missing_href', ['notes#link']),
    ('049_link_missing_address', 'link_missing_address', ['notes#link']),
    ('050_link_row_and_key', 'link_row_and_key', ['notes#addressing']),
    ('051_link_malformed', 'link_malformed', ['notes#syntax']),
]

CODE = {
    'duplicate_column': 'column-duplicate',
    'data_row_arity_mismatch': 'record-arity-mismatch',
    'agg_type_incompatible': 'agg-type-mismatch',
    'unknown_version': 'version-unknown',
    'invalid_utf8': 'encoding-invalid-bytes',
    'header_malformed_kv': 'kv-malformed',
    'header_unclosed_quote': 'kv-malformed',
    'header_invalid_value': 'value-invalid',
    'sidecar_reference_not_found': 'reference-not-found',
    'sidecar_reference_escapes_dir': 'reference-escapes-dir',
    'sidecar_has_data_section': 'data-in-reference-table',
    'encoding_unsupported': 'encoding-unknown',
    'header_missing_rows': 'table-missing-rows',
}


def code(c):
    return CODE.get(c, c.replace('_', '-'))


FILE_KEYS = {'delim', 'quote', 'null', 'header', 'encoding'}
TABLE_KEYS = {'rows', 'columns', 'reference'}
DROP_KEYS = {'version', 'checksum', 'original-size', 'schema'}
POST = re.compile(r'^\s*(ALTER\s+TABLE\b.*\bADD\s+CONSTRAINT|CREATE\s+(UNIQUE\s+)?INDEX|GRANT)\b', re.I)
TOKEN = re.compile(r'\S+?=(?:"(?:[^"]|"")*"|\S*)')


def kebab_attrs(s):
    for a, b in (('len_min=', 'len-min='), ('len_max=', 'len-max='), ('regexp_dialect=', 'regexp-dialect='),
                 ('posix_ere', 'posix-ere'), ('aggregate=count_distinct', 'aggregate=count-distinct')):
        s = s.replace(a, b)
    return s


def convert_header(tail):
    """Split an ExCSV header tail into first-line and table tokens.

    Well-formed tails are split key by key. A tail that does not tokenize cleanly is kept
    verbatim on the first line, so invalid fixtures stay invalid.
    """
    file_kv, table_kv, dialect = [], [], 'ansi'
    toks = TOKEN.findall(tail)
    if ' '.join(toks) != ' '.join(tail.split()) and tail.strip():
        kept = [t for t in tail.split() if not t.startswith(('version=', 'rows='))]
        rows = [t for t in tail.split() if t.startswith('rows=')]
        return kept, rows, dialect
    for t in toks:
        k, v = t.split('=', 1)
        if k in DROP_KEYS:
            continue
        if k == 'sql-dialect':
            dialect = v
        elif k in FILE_KEYS:
            file_kv.append(t)
        elif k in TABLE_KEYS:
            table_kv.append(t)
        else:
            file_kv.append(t)
    return file_kv, table_kv, dialect


def convert(text):
    lines = text.split('\n')
    m = re.match(r'#!excsv(.*?)(\r?)$', lines[0])
    if m:
        file_kv, table_kv, dialect = convert_header(m.group(1))
        cr = m.group(2)
        rest = lines[1:]
    else:
        file_kv, table_kv, dialect, cr, rest = [], [], 'ansi', '', lines
    out = ['# texttables=0.1' + ''.join(' ' + t for t in file_kv) + cr,
           '# table' + ''.join(' ' + t for t in table_kv) + cr]
    in_meta = True
    for ln in rest:
        eol = '\r' if ln.endswith('\r') else ''
        body = ln[:-1] if eol else ln
        if in_meta and body.startswith('#'):
            if body.startswith('##'):
                txt = body[2:].strip()
                out.append('# --' + (' ' + txt if txt else '') + eol)
            elif body.startswith('#@'):
                k, _, v = body[2:].partition(':')
                out.append(('# meta-' + k.strip().replace('_', '-') + ' ' + v.strip()).rstrip() + eol)
            elif body.startswith('#%'):
                k, _, v = body[2:].partition(':')
                out.append('# agg-' + k.strip().replace('_', '-') + ' ' + v.lstrip(' ') + eol)
            elif body.startswith('#$'):
                head, _, stmt = body[2:].partition(':')
                verb, _, d = head.partition('-')
                stmt = stmt[1:] if stmt.startswith(' ') else stmt
                d = d or dialect
                if verb == 'dql':
                    kw = 'sql-dql'
                elif verb == 'ddl':
                    kw = 'sql-post-data' if POST.match(stmt) else 'sql-pre-data'
                else:
                    kw = 'x-sql-' + verb
                out.append(f'# {kw} {d} {stmt}' + eol)
            elif body.startswith('#chart-'):
                eng, _, payload = body[1:].partition(':')
                out.append('# ' + eng + ' ' + payload.strip() + eol)
            elif re.match(r'#(column|chart|note|link)\b', body):
                out.append('# ' + kebab_attrs(body[1:]) + eol)
            else:
                out.append('# x-' + body[1:] + eol)
        else:
            in_meta = False
            out.append(ln)
    return '\n'.join(out)


def port(group, items, manifest, old):
    for n, (oid, slug, anchors) in enumerate(items, 1):
        srcdir = SRC / 'plain' / group
        src = srcdir / (oid + '.excsv')
        new = f'{n:03d}_{slug}'
        dstdir = DST / 'text' / group
        dstdir.mkdir(parents=True, exist_ok=True)
        dst = dstdir / (new + '.txtab')
        raw = src.read_bytes()
        try:
            text = raw.decode('utf-8')
        except UnicodeDecodeError:
            text = None
        if text is None:
            head, _, tail = raw.partition(b'\n')
            conv = convert(head.decode('utf-8').lstrip(BOM)).encode('utf-8')
            dst.write_bytes(conv + b'\n' + tail)
        else:
            keep_bom = oid in ('023_utf8_bom_start', '046_encoding_mismatch')
            body = text.lstrip(BOM)
            for sib in sorted(srcdir.glob(oid + '.*')):
                if sib.suffix in ('.csv', '.tsv'):
                    newsib = new + sib.suffix
                    shutil.copyfile(sib, dstdir / newsib)
                    body = body.replace(sib.name, newsib)
            conv = convert(body)
            with open(dst, 'w', encoding='utf-8', newline='') as f:
                f.write((BOM if keep_bom else '') + conv)

        e = old.get(f'plain/{group}/{oid}.excsv', {})
        exp = dict(e.get('expect', {}) or {})
        x = {'parse': exp.get('parse', 'ok')}
        if 'error_kind' in exp:
            x['error_kind'] = code(exp['error_kind'])
        if 'warnings' in exp:
            x['warnings'] = [code(w) for w in exp['warnings']]
        if exp.get('verify'):
            x['verify'] = exp['verify']
        hdr = exp.get('header') or {}
        fl = {k: hdr[k] for k in ('delim', 'quote', 'null', 'header', 'encoding') if k in hdr}
        if fl:
            x['first_line'] = fl
        t = {k: exp[k] for k in ('rows', 'columns', 'notes', 'links', 'charts', 'aggregates', 'meta', 'computed') if k in exp}
        if t:
            x['tables'] = [t]
        if 'sql' in exp:
            s = exp['sql']
            sq = {k: v for k, v in s.items() if k not in ('ddl_count', 'dql_count', 'apply_target', 'apply_warnings')}
            if 'ddl_count' in s:
                sq['ddl'] = s['ddl_count']
            if 'dql_count' in s:
                sq['dql'] = s['dql_count']
            if sq:
                x['sql'] = sq
            if 'apply_target' in s:
                x['apply'] = {'target': s['apply_target'], 'warnings': [code(w) for w in s.get('apply_warnings', [])]}
        manifest.append({'id': f'text/{group}/{new}.txtab', 'ported_from': 'excsv:' + oid,
                         'exercises': anchors, 'expect': x})


def main():
    docs = list(yaml.safe_load_all(open(SRC / 'fixtures.yaml', encoding='utf-8-sig')))
    old = {e['id']: e for e in docs[1]}
    manifest = []
    port('valid', VALID, manifest, old)
    port('invalid', INVALID, manifest, old)
    out = DST / 'generate' / 'port.yaml'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(yaml.safe_dump(manifest, allow_unicode=True, sort_keys=False, width=200), encoding='utf-8')
    print(len(manifest), 'fixtures ported')


if __name__ == '__main__':
    main()
