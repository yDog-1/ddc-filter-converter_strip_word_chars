# ddc-filter-converter_strip_completion_text_chars

A ddc.vim converter that strips matched strings from completion text fields,
including `word` and LSP payload text (`user_data.lspitem` when available).

## Params

`patterns` is an array of JavaScript regex pattern strings.

Example:

```vim
call ddc#custom#patch_global('sourceOptions', #{
      \ '_': #{
      \   converters: ['converter_strip_completion_text_chars'],
      \ },
      \})

call ddc#custom#patch_global('filterParams', #{
      \ converter_strip_completion_text_chars: #{
      \   patterns: [
      \     '[-_]',
      \     'foo',
      \   ],
      \ },
      \})
```

Each pattern is compiled with global flag (`g`) and applied in order to
completion text fields. If `word` becomes an empty string, it is kept as-is.
