/* Web Worker for off-thread ExcelJS colored workbook export */
/* global importScripts, ExcelJS, HK2ExcelIO */
importScripts("../vendor/exceljs.min.js", "./security.js", "./engine.js", "./excel-io.js");

self.onmessage = async function (event) {
  const msg = event && event.data ? event.data : {};
  try {
    const out = await HK2ExcelIO.exportColoredExcelBuffer(
      ExcelJS,
      msg.buffer,
      msg.payload,
      msg.rules,
      msg.options || {}
    );
    let transferBuf;
    if (out instanceof ArrayBuffer) {
      transferBuf = out;
    } else if (ArrayBuffer.isView(out)) {
      transferBuf = out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength);
    } else {
      transferBuf = new Uint8Array(out).buffer;
    }
    self.postMessage({ id: msg.id, ok: true, buffer: transferBuf }, [transferBuf]);
  } catch (err) {
    self.postMessage({
      id: msg.id,
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
};
