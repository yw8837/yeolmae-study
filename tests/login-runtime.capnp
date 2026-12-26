using Workerd = import "/workerd/workerd.capnp";
const config :Workerd.Config = (services = [
  (name="login", worker=(
    compatibilityDate="2025-09-01",
    globalOutbound="provider",
    modules=[
      (name="test.mjs", esModule=embed "login-runtime.mjs"),
      (name="worker.mjs", esModule=embed "../server/worker.mjs"),
      (name="challenges.mjs", esModule=embed "../server/challenges.mjs")
    ])),
  (name="provider", worker=(
    compatibilityDate="2025-09-01",
    modules=[(name="provider.mjs", esModule=embed "login-provider.mjs")]))
]);
