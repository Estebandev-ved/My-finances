/**
 * Lee el texto de la captura de un comprobante. Todo ocurre en el teléfono: la imagen no se sube a ningún servidor.
 * La primera vez descarga el modelo de español (unos pocos MB), así que pide internet.
 */
export async function readReceiptText(image: Blob): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('spa')
  try {
    const { data } = await worker.recognize(image)
    return data.text
  } finally {
    await worker.terminate()
  }
}
