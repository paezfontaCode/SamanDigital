#!/usr/bin/env python3
"""
SamanDigital — Setup único para Windows 11 (y otros SO)
========================================================

Uso:
    python setup.py            # Instalación completa (primera vez)
    python setup.py --check    # Solo verificar prerrequisitos
    python setup.py --start    # Arrancar servidor
    python setup.py --backup   # Crear backup manual
    python setup.py --admin    # Crear usuario admin interactivo

Qué hace la instalación completa:
    1. Verifica prerrequisitos (Node.js, npm, sqlite3)
    2. Crea directorios data/, backups/, logs/
    3. Inicializa la base SQLite con schema.sql + seed.sql
    4. Genera .env con secretos aleatorios
    5. Instala dependencias del servidor (npm install)
    6. Construye el cliente (cd client && npm install && npm run build)
    7. Crea usuario ADMIN interactivo
    8. Verifica todo y muestra cómo arrancar

 Compatible con Windows 11, Linux y macOS. Sin dependencias externas de Python.
"""

import os
import sys
import subprocess
import secrets
import sqlite3
import shutil
import json
import getpass
from pathlib import Path

# Colores para consola (Windows 10+ soporta ANSI)
class C:
    OK = '\033[92m'
    WARN = '\033[93m'
    ERR = '\033[91m'
    INFO = '\033[96m'
    BOLD = '\033[1m'
    END = '\033[0m'

def enable_colors():
    if sys.platform == 'win32':
        os.system('')  # Habilita ANSI en Windows 10+

def ok(msg): print(f'{C.OK}[OK]{C.END} {msg}')
def warn(msg): print(f'{C.WARN}[WARN]{C.END} {msg}')
def err(msg): print(f'{C.ERR}[ERROR]{C.END} {msg}')
def info(msg): print(f'{C.INFO}[INFO]{C.END} {msg}')
def header(msg): print(f'\n{C.BOLD}=== {msg} ==={C.END}')

# Habilitar colores al importar
enable_colors()

PROJECT_DIR = Path(__file__).parent.resolve()
DATA_DIR = PROJECT_DIR / 'data'
BACKUPS_DIR = PROJECT_DIR / 'backups'
LOGS_DIR = PROJECT_DIR / 'logs'
DB_PATH = DATA_DIR / 'samandigital.db'
ENV_FILE = PROJECT_DIR / '.env'
ENV_EXAMPLE = PROJECT_DIR / '.env.example'
SCHEMA_FILE = PROJECT_DIR / 'schema.sql'
SEED_FILE = PROJECT_DIR / 'seed.sql'


def run(cmd, cwd=None, check=True, capture=False, shell=False):
    """Ejecuta comando y maneja errores."""
    try:
        if capture:
            r = subprocess.run(cmd, cwd=cwd, check=check, capture_output=True, text=True, shell=shell)
            return r.stdout.strip()
        else:
            subprocess.run(cmd, cwd=cwd, check=check, shell=shell)
            return None
    except subprocess.CalledProcessError as e:
        err(f'Comando falló: {" ".join(cmd) if isinstance(cmd, list) else cmd}')
        if e.stderr:
            err(f'stderr: {e.stderr}')
        if check:
            sys.exit(1)
        return None


def check_command(cmd, label, min_version=None):
    """Verifica que un comando existe."""
    found = shutil.which(cmd) or shutil.which(cmd + '.cmd') or shutil.which(cmd + '.exe')
    if not found:
        # Intentar con cmd /c en Windows
        try:
            r = subprocess.run(f'{cmd} --version', shell=True, capture_output=True, text=True)
            if r.returncode == 0:
                found = True
        except:
            pass
    if found:
        try:
            version = subprocess.run(f'{cmd} --version', shell=True, capture_output=True, text=True).stdout.strip()
            version_first_line = version.split('\n')[0] if version else ''
            ok(f'{label}: {version_first_line}')
            return True
        except:
            ok(f'{label}: encontrado')
            return True
    else:
        err(f'{label}: NO encontrado')
        return False


def step_check_prerequisites():
    header('Verificando prerrequisitos')
    info(f'Sistema: {sys.platform}')
    info(f'Python: {sys.version.split()[0]}')
    info(f'Proyecto: {PROJECT_DIR}')

    all_ok = True
    if not check_command('node', 'Node.js'):
        all_ok = False
        info('  Descargar de: https://nodejs.org/ (LTS recomendado)')
    if not check_command('npm', 'npm'):
        all_ok = False
    if not check_command('sqlite3', 'SQLite3'):
        warn('SQLite3 CLI no encontrado (no es obligatorio, pero recomendado para gestión manual)')
        info('  Descargar de: https://www.sqlite.org/download.html')

    if not all_ok:
        err('Faltan prerrequisitos. Instala lo anterior y vuelve a ejecutar setup.py')
        sys.exit(1)
    ok('Prerrequisitos OK')
    return True


def step_create_dirs():
    header('Creando directorios')
    for d in [DATA_DIR, BACKUPS_DIR, LOGS_DIR]:
        d.mkdir(parents=True, exist_ok=True)
        ok(f'Directorio: {d.name}/')


def step_init_db():
    header('Inicializando base de datos')
    if DB_PATH.exists():
        warn(f'BD ya existe: {DB_PATH}')
        resp = input('  ¿Reinicializar? (borra todos los datos) [s/N]: ').strip().lower()
        if resp != 's':
            ok('BD conservada')
            return
        DB_PATH.unlink()
        for ext in ['-wal', '-shm', '-journal']:
            f = Path(str(DB_PATH) + ext)
            if f.exists(): f.unlink()

    if not SCHEMA_FILE.exists():
        err(f'No se encontró schema.sql en {SCHEMA_FILE}')
        sys.exit(1)

    info(f'Cargando schema desde {SCHEMA_FILE.name}...')
    schema_sql = SCHEMA_FILE.read_text(encoding='utf-8')
    conn = sqlite3.connect(str(DB_PATH))
    try:
        conn.executescript(schema_sql)
        conn.commit()
        ok('Schema aplicado')
    except Exception as e:
        err(f'Error cargando schema: {e}')
        sys.exit(1)

    if SEED_FILE.exists():
        info(f'Cargando seed desde {SEED_FILE.name}...')
        seed_sql = SEED_FILE.read_text(encoding='utf-8')
        try:
            conn.executescript(seed_sql)
            conn.commit()
            ok('Seed aplicado')
        except Exception as e:
            warn(f'Seed ya aplicado o error menor: {e}')

    # Integrity check
    check = conn.execute('PRAGMA integrity_check').fetchone()[0]
    if check == 'ok':
        ok('integrity_check OK')
    else:
        err(f'integrity_check falló: {check}')
        sys.exit(1)

    # Verificar
    c = conn.execute('SELECT COUNT(*) FROM configuracion').fetchone()[0]
    info(f'Configuración: {c} claves')
    c = conn.execute('SELECT COUNT(*) FROM categorias').fetchone()[0]
    info(f'Categorías: {c}')
    c = conn.execute('SELECT COUNT(*) FROM usuarios').fetchone()[0]
    info(f'Usuarios: {c}')
    c = conn.execute('SELECT COUNT(*) FROM sqlite_master WHERE type="trigger"').fetchone()[0]
    info(f'Triggers: {c}')

    conn.close()
    ok(f'BD lista: {DB_PATH}')


def step_create_env():
    header('Configurando .env')
    if ENV_FILE.exists():
        warn('.env ya existe. Conservando.')
        return

    if not ENV_EXAMPLE.exists():
        err(f'No se encontró .env.example')
        sys.exit(1)

    content = ENV_EXAMPLE.read_text(encoding='utf-8')

    # Generar secretos
    jwt_secret = secrets.token_hex(32)
    jwt_refresh = secrets.token_hex(32)

    # Reemplazar placeholders
    content = content.replace('REEMPLAZAR_CON_OPENSSL_RAND_HEX_32', jwt_secret)
    content = content.replace('REEMPLAZAR_OTRO_OPENSSL_RAND_HEX_32', jwt_refresh)

    # Ajustar DB_PATH a ruta absoluta del proyecto
    content = content.replace('./data/samandigital.db', str(DB_PATH).replace('\\', '/'))
    content = content.replace('./backups', str(BACKUPS_DIR).replace('\\', '/'))
    content = content.replace('./logs', str(LOGS_DIR).replace('\\', '/'))

    ENV_FILE.write_text(content, encoding='utf-8')
    ok('.env creado con secretos generados')
    info(f'  JWT_SECRET: {jwt_secret[:8]}...{jwt_secret[-8:]}')
    info(f'  JWT_REFRESH_SECRET: {jwt_refresh[:8]}...{jwt_refresh[-8:]}')


def step_install_deps():
    header('Instalando dependencias del servidor')
    info('Ejecutando: npm install')
    run(['npm', 'install'], cwd=str(PROJECT_DIR))
    ok('Dependencias del servidor instaladas')


def step_build_client():
    header('Construyendo cliente React')
    client_dir = PROJECT_DIR / 'client'
    if not client_dir.exists():
        err(f'No se encontró client/ en {client_dir}')
        sys.exit(1)

    info('Instalando dependencias del cliente...')
    run(['npm', 'install'], cwd=str(client_dir))
    ok('Dependencias del cliente instaladas')

    info('Construyendo cliente (vite build)...')
    run(['npm', 'run', 'build'], cwd=str(client_dir))
    ok('Cliente construido en client/dist/')


def step_create_admin():
    header('Crear usuario ADMIN')
    # Verificar si ya hay usuarios reales (no el placeholder del seed)
    conn = sqlite3.connect(str(DB_PATH))
    real_users = conn.execute("SELECT username FROM usuarios WHERE password_hash NOT LIKE '%REEMPLAZAR%'").fetchall()
    if real_users:
        warn(f'Ya hay {len(real_users)} usuario(s) real(es): {[u[0] for u in real_users]}')
        resp = input('  ¿Crear otro admin? [s/N]: ').strip().lower()
        if resp != 's':
            conn.close()
            return

    print('\nConfiguración del usuario ADMIN inicial:')
    print('  Requisitos contraseña: min 10 chars, mayúsculas, minúsculas, dígitos, símbolos\n')

    username = input('  Username: ').strip()
    while not username:
        username = input('  Username (no vacío): ').strip()

    password = getpass.getpass('  Contraseña: ')
    while len(password) < 10 or not any(c.isupper() for c in password) or not any(c.islower() for c in password) or not any(c.isdigit() for c in password) or not any(not c.isalnum() for c in password):
        warn('Contraseña débil. Requisitos: min 10, mayúscula, minúscula, dígito, símbolo')
        password = getpass.getpass('  Contraseña: ')

    nombre = input(f'  Nombre visible (default: {username}): ').strip() or username

    info(f'Creando usuario {username}...')
    run(['node', 'scripts/bootstrap-admin.js', f'--username={username}', f'--password={password}'], cwd=str(PROJECT_DIR))
    ok(f'Usuario ADMIN "{username}" creado')

    # Si el usuario creado no es el placeholder, podemos marcar el placeholder como inactivo
    conn.close()


def step_verify():
    header('Verificación final')
    checks = []
    checks.append(('schema.sql existe', SCHEMA_FILE.exists()))
    checks.append(('seed.sql existe', SEED_FILE.exists()))
    checks.append(('.env existe', ENV_FILE.exists()))
    checks.append(('.env.example existe', ENV_EXAMPLE.exists()))
    checks.append(('data/samandigital.db existe', DB_PATH.exists()))
    checks.append(('node_modules/ existe', (PROJECT_DIR / 'node_modules').exists()))
    checks.append(('client/node_modules/ existe', (PROJECT_DIR / 'client' / 'node_modules').exists()))
    checks.append(('client/dist/ existe', (PROJECT_DIR / 'client' / 'dist').exists()))
    checks.append(('server/index.js existe', (PROJECT_DIR / 'server' / 'index.js').exists()))

    all_ok = True
    for label, result in checks:
        if result:
            ok(label)
        else:
            err(label)
            all_ok = False

    if not all_ok:
        err('Algunas verificaciones fallaron. Revisa los pasos anteriores.')
        sys.exit(1)

    ok('Todas las verificaciones pasaron')


def step_health_check():
    header('Arrancando servidor para test')
    info('Arrancando servidor en background...')
    try:
        proc = subprocess.Popen(
            ['node', 'server/index.js'],
            cwd=str(PROJECT_DIR),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        import time
        time.sleep(3)

        # Health check
        try:
            import urllib.request
            r = urllib.request.urlopen('http://localhost:3000/api/health', timeout=5)
            data = json.loads(r.read())
            if data.get('status') == 'ok':
                ok(f'Health check OK: {data}')
            else:
                err(f'Health check inesperado: {data}')
        except Exception as e:
            err(f'Health check falló: {e}')
            # Mostrar logs del server
            if proc.poll() is None:
                proc.terminate()
            out, err_out = proc.communicate(timeout=3)
            if out: info(f'stdout: {out[:1000]}')
            if err_out: err(f'stderr: {err_out[:1000]}')
            return False
        finally:
            if proc.poll() is None:
                proc.terminate()
                proc.wait(timeout=5)
        ok('Servidor arranca correctamente')
        return True
    except Exception as e:
        err(f'No se pudo arrancar el servidor: {e}')
        return False


def print_next_steps():
    header('¡Instalación completa!')
    print(f"""
{C.BOLD}SamanDigital v4.0 está listo.{C.END}

{C.BOLD}Para arrancar el servidor:{C.END}
    cd {PROJECT_DIR}
    npm start

{C.BOLD}El servidor estará disponible en:{C.END}
    http://localhost:3000

{C.BOLD}Para arrancar en modo desarrollo (con hot reload):{C.END}
    Terminal 1 (servidor):
        npm start

    Terminal 2 (cliente, hot reload):
        cd client
        npm run dev
        → http://localhost:5173

{C.BOLD}Comandos útiles:{C.END}
    python setup.py --check     Verificar prerrequisitos
    python setup.py --start     Arrancar servidor
    python setup.py --backup    Crear backup manual
    python setup.py --admin     Crear otro usuario admin
    npm run backup              Backup desde Node.js
    npm run bootstrap:admin -- --username=X --password=Y   Crear admin desde CLI

{C.BOLD}Acceder al sistema:{C.END}
    Usuario: el que creaste en este setup
    URL: http://localhost:3000

{C.BOLD}Documentación:{C.END}
    docs/SamanDigital_Especificacion_Unica_v4.0.md   Spec completo
    docs/REGLAS_UNICAS.md                             Reglas no negociables
    docs/CHECKLIST_DESARROLLO.md                      Progreso por fases

{C.BOLD}Importante:{C.END}
    - Cambia la contraseña del admin tras el primer login (política obligatoria)
    - Configura la tasa del día en Configuración → tasas antes de operar
    - Abre caja en Caja → Abrir caja antes del primer cobro
    - Ejecuta backups periódicos: python setup.py --backup
""")


def cmd_start():
    info('Arrancando servidor...')
    info(f'  Directorio: {PROJECT_DIR}')
    info('  Presiona Ctrl+C para detener')
    print()
    try:
        subprocess.run(['node', 'server/index.js'], cwd=str(PROJECT_DIR))
    except KeyboardInterrupt:
        print('\n' + warn('Servidor detenido'))


def cmd_backup():
    header('Creando backup manual')
    run(['node', 'scripts/backup.js'], cwd=str(PROJECT_DIR))


def cmd_admin():
    header('Crear usuario ADMIN')
    step_create_admin()


def cmd_check():
    step_check_prerequisites()


def main():
    args = sys.argv[1:]

    if '--help' in args or '-h' in args:
        print(__doc__)
        return

    if '--check' in args:
        cmd_check()
        return

    if '--start' in args:
        cmd_start()
        return

    if '--backup' in args:
        cmd_backup()
        return

    if '--admin' in args:
        cmd_admin()
        return

    # Instalación completa
    print(f'{C.BOLD}')
    print('=' * 60)
    print('  SamanDigital v4.0 — Instalador local')
    print('=' * 60)
    print(f'{C.END}')

    step_check_prerequisites()
    step_create_dirs()
    step_init_db()
    step_create_env()
    step_install_deps()
    step_build_client()
    step_create_admin()
    step_verify()
    step_health_check()
    print_next_steps()


if __name__ == '__main__':
    main()
