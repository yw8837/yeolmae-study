"""Build a disposable Android emulator probe. Nothing here is published as an app."""
import os
from pathlib import Path
from subprocess import run
from zipfile import ZipFile


src = Path(__file__).resolve().parent
out = src.parents[1] / "output/word-trip-qa/android"
sdk = Path(os.environ["ANDROID_HOME"])
tools = sdk / "build-tools/35.0.0"
jar = sdk / "platforms/android-35/android.jar"


def step(*args):
    run(list(map(str, args)), cwd=out, check=True)


def build():
    out.mkdir(parents=True, exist_ok=True)
    for sub in ("classes", "dex"):
        (out / sub).mkdir(exist_ok=True)
    step(tools/"aapt2.exe", "link", "-I", jar, "--manifest", src/"AndroidManifest.xml", "-o", "unsigned.apk")
    step("javac", "-J-Xmx96m", "-encoding", "UTF-8", "--release", "11", "-cp", jar,
         "-d", "classes", src/"Probe.java", src/"Checks.java")
    step("java", "-Xmx128m", "-XX:ActiveProcessorCount=2", "-cp", tools/"lib/d8.jar",
         "com.android.tools.r8.D8", "--min-api", "29", "--lib", jar, "--output", "dex",
         *sorted((out/"classes").rglob("*.class")))
    with ZipFile(out/"unsigned.apk", "a") as z:
        z.write(out/"dex/classes.dex", "classes.dex")
        z.write(src/"observe.js", "assets/observe.js")
    step(tools/"zipalign.exe", "-f", "4", "unsigned.apk", "aligned.apk")
    key = out/"disposable-debug.p12"
    if not key.exists():
        step("keytool", "-J-Xmx96m", "-genkeypair", "-keystore", key, "-storepass", "android",
             "-keypass", "android", "-alias", "disposable", "-dname", "CN=Android QA",
             "-keyalg", "RSA", "-validity", "30")
    sign = ["java", "-Xmx96m", "-jar", tools/"lib/apksigner.jar"]
    step(*sign, "sign", "--ks", key, "--ks-pass", "pass:android", "--out", "probe.apk", "aligned.apk")
    step(*sign, "verify", "probe.apk")
    print("TEMP_TEST_APK_OK", (out/"probe.apk").stat().st_size)


if __name__ == "__main__":
    build()
