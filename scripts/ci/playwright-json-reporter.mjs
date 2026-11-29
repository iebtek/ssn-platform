import { writeFileSync } from "node:fs";

// Pertahankan ID tiap proyek. Reporter JSON bawaan menyatukan proyek dengan judul tes yang sama.
export default class PlaywrightJsonReporter {
  errors = [];

  onBegin(_config, suite) {
    this.suite = suite;
  }

  onError(error) {
    this.errors.push(error.message ?? error.value ?? "");
  }

  onEnd() {
    const tests = this.suite.allTests().map((tes) => ({
      id: tes.id,
      nama: tes.titlePath().slice(2).join(" › "),
      proyek: tes.parent.project()?.name,
      status: tes.outcome(),
      results: tes.results.map(({ status, errors }) => ({
        status,
        errors: errors.map((error) => error.message ?? error.value ?? ""),
      })),
    }));
    writeFileSync(process.env.SSN_PW_REPORT, JSON.stringify({ errors: this.errors, tests }));
  }
}
