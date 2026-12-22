import sys,importlib,pack
m,vox=sys.argv[1],float(sys.argv[2]); only=sys.argv[3].split(',') if len(sys.argv)>3 else None
mod=importlib.import_module(m); p=mod.build(vox) if only is None else mod.build(vox,only=only)
pack.pack(p,'/tmp/claude-0/s/576911324964/scratchpad/www/%s.bin'%m)
