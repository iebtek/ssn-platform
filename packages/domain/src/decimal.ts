// Bilangan rasional agar pembagian harga tidak membulat di tengah putar ulang.
export type Decimal = number | string;

function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a < 0n ? -a : a;
}

export class Fraction {
  readonly numerator: bigint;
  readonly denominator: bigint;

  constructor(n: bigint, d = 1n) {
    if (d <= 0n) throw new RangeError("Penyebut harus positif.");
    const divisor = gcd(n, d);
    this.numerator = n / divisor;
    this.denominator = d / divisor;
  }

  static from(value: Decimal) {
    const parts = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(String(value));
    if (!parts) throw new RangeError("Angka desimal tidak valid.");
    const [, sign, whole, decimals = "", power = "0"] = parts;
    const scale = decimals.length - Number(power);
    if (Math.abs(scale) > 1000) throw new RangeError("Angka di luar jangkauan.");
    const n = BigInt(sign + whole + decimals);
    return new Fraction(n * 10n ** BigInt(Math.max(0, -scale)), 10n ** BigInt(Math.max(0, scale)));
  }

  plus(b: Fraction) {
    return new Fraction(this.numerator * b.denominator + b.numerator * this.denominator, this.denominator * b.denominator);
  }

  minus(b: Fraction) {
    return this.plus(new Fraction(-b.numerator, b.denominator));
  }

  times(b: Fraction) {
    return new Fraction(this.numerator * b.numerator, this.denominator * b.denominator);
  }

  over(b: Fraction) {
    return new Fraction(this.numerator * b.denominator, this.denominator * b.numerator);
  }

  decimal(places = 12): string {
    const magnitude = this.numerator < 0n ? -this.numerator : this.numerator;
    const scaled = magnitude * 10n ** BigInt(places);
    const rounded = (2n * scaled + this.denominator) / (2n * this.denominator);
    const digits = String(rounded).padStart(places + 1, "0");
    const suffix = places ? digits.slice(-places).replace(/0+$/, "") : "";
    const whole = places ? digits.slice(0, -places) : digits;
    return (this.numerator < 0n && rounded ? "-" : "") + whole + (suffix ? "." + suffix : "");
  }
}

export function nonNegative(value: Decimal) {
  const n = Fraction.from(value);
  if (n.numerator < 0n) throw new RangeError("Angka harus nol atau positif.");
  return n;
}

// Satu langkah saldo = 0,001 satuan dasar.
export function milli(value: Fraction) {
  const scaled = value.numerator * 1000n;
  if (scaled % value.denominator) throw new RangeError("Jumlah dasar maksimal tiga desimal.");
  return scaled / value.denominator;
}

export function quantity(value: bigint): number {
  const text = new Fraction(value, 1000n).decimal(3);
  const result = Number(text);
  if (!Number.isFinite(result) || milli(Fraction.from(result)) !== value) throw new RangeError("Jumlah di luar jangkauan.");
  return result;
}
