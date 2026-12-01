#include <stdio.h>
#include <string.h>
#include "zint.h"
/* lines: kind \t ecc \t text  -> prints W H then rows */
int main(void) {
    char line[4096];
    while (fgets(line, sizeof line, stdin)) {
        line[strcspn(line, "\n")] = 0;
        char *kind = strtok(line, "\t"), *ecc = strtok(NULL, "\t"), *text = strtok(NULL, "");
        struct zint_symbol *s = ZBarcode_Create();
        s->input_mode = UNICODE_MODE; s->show_hrt = 0;
        int e = ecc[0]=='M'?2:ecc[0]=='Q'?3:ecc[0]=='H'?4:1;
        int ascii = 1; for (char *p = text; *p; p++) if ((unsigned char)*p > 127) ascii = 0;
        if (!strcmp(kind,"qr")) { s->symbology = BARCODE_QRCODE; s->option_1 = e; }
        else if (!strcmp(kind,"microqr")) { s->symbology = BARCODE_MICROQR; s->option_1 = e; }
        else if (!strcmp(kind,"datamatrix")) s->symbology = BARCODE_DATAMATRIX;
        else if (!strcmp(kind,"code39")) s->symbology = BARCODE_CODE39;
        else if (!strcmp(kind,"code128")) s->symbology = BARCODE_CODE128;
        if ((!strcmp(kind,"qr") || !strcmp(kind,"datamatrix")) && !ascii) s->eci = 26;
        if (ZBarcode_Encode(s, (unsigned char*)text, strlen(text)) >= ZINT_ERROR) { printf("ERR %s\n", s->errtxt); ZBarcode_Delete(s); continue; }
        printf("%d %d", s->width, s->rows);
        for (int r = 0; r < s->rows; r++) { putchar(' '); for (int c = 0; c < s->width; c++) putchar((s->encoded_data[r][c/8] >> (c%8) & 1) ? '1':'0'); }
        putchar('\n'); ZBarcode_Delete(s);
    }
    return 0;
}
