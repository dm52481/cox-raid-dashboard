# -*- mode: python ; coding: utf-8 -*-
a = Analysis(
    ['app/server.py'],
    pathex=[],
    binaries=[],
    datas=[('app/dashboard.html', '.'), ('app/js/raid-parser.js', 'js'), ('app/js/filesystem.js', 'js')],
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
)
pyz = PYZ(a.pure)
exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='CoXRaidDashboard',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,
)
