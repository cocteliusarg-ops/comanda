package com.jota.comanda;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import java.io.FileNotFoundException;

/** Deja que la cámara escriba la foto del ticket en un solo archivo temporal de la app. Nada más. */
public class FotoProvider extends ContentProvider {

    static final String AUTORIDAD = "com.jota.comanda.fotos";
    static final Uri CAMARA = Uri.parse("content://" + AUTORIDAD + "/cam.jpg");

    @Override public boolean onCreate() { return true; }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!"/cam.jpg".equals(uri.getPath()) || getContext() == null) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(Fotos.temporal(getContext()),
                ParcelFileDescriptor.parseMode(mode.contains("w") ? "rwt" : "r"));
    }

    @Override public String getType(Uri uri) { return "image/jpeg"; }
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) { return null; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
