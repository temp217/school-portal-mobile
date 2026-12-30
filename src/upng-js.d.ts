declare module 'upng-js' {
  interface Png { width: number; height: number }
  const UPNG: { decode(file: ArrayBuffer): Png; toRGBA8(png: Png): ArrayBuffer[] }
  export default UPNG
}
