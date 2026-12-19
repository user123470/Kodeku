import ast, sys, builtins, inspect, linecache, traceback


def _dunder(name):
    return name.startswith('__') and name.endswith('__')


def _called_name(call):
    f = call.func
    if isinstance(f, ast.Name):
        return f.id
    if isinstance(f, ast.Attribute):
        return f.attr
    return None


def _calls_in(fn):
    """Names called directly in fn (not inside nested functions, lambdas or classes)."""
    found = set()
    stack = list(fn.body)
    while stack:
        n = stack.pop()
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda, ast.ClassDef)):
            continue
        if isinstance(n, ast.Call):
            nm = _called_name(n)
            if nm:
                found.add(nm)
        stack.extend(ast.iter_child_nodes(n))
    return found


def _async_names(tree):
    fns = [n for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))]
    names = {'input'}
    changed = True
    while changed:
        changed = False
        for f in fns:
            if f.name in names or _dunder(f.name):
                continue
            if _calls_in(f) & names:
                names.add(f.name)
                changed = True
    return names


class _Asyncify(ast.NodeTransformer):
    """Turns functions that (directly or indirectly) call input() into async functions
    and awaits their calls, so input() can wait for the user without blocking."""

    def __init__(self, names):
        self.names = names
        self.ctx = [True]  # True where 'await' is allowed

    def _walk(self, node, can_await):
        self.ctx.append(can_await)
        self.generic_visit(node)
        self.ctx.pop()

    def visit_FunctionDef(self, node):
        is_async = node.name in self.names and not _dunder(node.name)
        self._walk(node, is_async)
        if is_async:
            fields = {f: getattr(node, f) for f in node._fields if hasattr(node, f)}
            new = ast.AsyncFunctionDef(**fields)
            return ast.copy_location(new, node)
        return node

    def visit_AsyncFunctionDef(self, node):
        self._walk(node, True)
        return node

    def visit_Lambda(self, node):
        self._walk(node, False)
        return node

    def visit_ClassDef(self, node):
        self._walk(node, False)
        return node

    def visit_Call(self, node):
        self.generic_visit(node)
        name = _called_name(node)
        if name not in self.names:
            return node
        can = self.ctx[-1]
        if name == 'input' and isinstance(node.func, ast.Name):
            if can:
                return ast.copy_location(ast.Await(value=node), node)
            return ast.copy_location(
                ast.Call(func=ast.Name(id='_pc_noinput', ctx=ast.Load()), args=[], keywords=[]), node)
        if can:
            wrapped = ast.Call(func=ast.Name(id='_pc_aw', ctx=ast.Load()), args=[node], keywords=[])
            return ast.copy_location(ast.Await(value=ast.copy_location(wrapped, node)), node)
        return node


async def _pc_aw(v):
    return (await v) if inspect.isawaitable(v) else v


async def _pc_input(prompt=''):
    try:
        sys.stdout.flush()
    except Exception:
        pass
    return await _pc_ask(str(prompt))


def _pc_noinput(*a, **k):
    raise RuntimeError("input() can't be used inside __init__, lambdas or class bodies here. "
                       "Move it into a normal function.")


def _print_error(e):
    frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == 'main.py']
    out = ''
    if frames:
        out += 'Traceback (most recent call last):\n' + ''.join(traceback.format_list(frames))
    out += ''.join(traceback.format_exception_only(type(e), e))
    sys.stderr.write(out)
    sys.stderr.flush()


async def _pc_main(src):
    g = {'__name__': '__main__', '__builtins__': builtins, 'input': _pc_input,
         '_pc_aw': _pc_aw, '_pc_noinput': _pc_noinput}
    linecache.cache['main.py'] = (len(src), None, src.splitlines(True), 'main.py')
    try:
        tree = ast.parse(src, 'main.py')
        names = _async_names(tree)
        tree = _Asyncify(names).visit(tree)
        ast.fix_missing_locations(tree)
        code = compile(tree, 'main.py', 'exec', flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)
        r = eval(code, g)
        if inspect.isawaitable(r):
            await r
        sys.stdout.flush()
        return 0
    except SystemExit as e:
        sys.stdout.flush()
        c = e.code
        if c is None:
            return 0
        if isinstance(c, int):
            return c
        sys.stderr.write(str(c) + '\n')
        return 1
    except BaseException as e:
        try:
            sys.stdout.flush()
        except Exception:
            pass
        _print_error(e)
        return 1
