import { Injectable } from '@angular/core';
import { initializeApp } from 'firebase/app';
import {
  getFirestore, collection, getDocs, addDoc,
  updateDoc, deleteDoc, doc, query, orderBy, Firestore, setDoc
} from 'firebase/firestore';
import {
  getStorage, ref, uploadBytes, getDownloadURL, FirebaseStorage
} from 'firebase/storage';
import { StorageService } from './storage';
import { Ingreso } from '../models/ingreso.model';
import { Egreso } from '../models/egreso.model';
import { Temporada } from '../models/temporada.model';
import { Partido } from '../models/partido.model';
import { Club } from '../models/club.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class FirebaseService extends StorageService {
  private db: Firestore;
  private storageFs: FirebaseStorage;

  constructor() {
    super();
    const app = initializeApp(environment.firebase);
    this.db = getFirestore(app);
    this.storageFs = getStorage(app);

  }

  private getFechaSolo(): string {
    const hoy = new Date();
    const y = hoy.getFullYear();
    const m = String(hoy.getMonth() + 1).padStart(2, '0');
    const d = String(hoy.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // ── Ingresos ──────────────────────────────────────
  async getIngresos(): Promise<Ingreso[]> {
    try {
      const q = query(
        collection(this.db, 'ingresos'),
        orderBy('fechaCreacion', 'desc')
      );
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }) as Ingreso);
    } catch (e) {
      console.error('Error getIngresos:', e);
      return [];
    }
  }

  async guardarIngreso(ingreso: Ingreso): Promise<void> {
    try {
      const { id, ...datos } = ingreso;
      await addDoc(collection(this.db, 'ingresos'), {
        ...datos,
        _id: id,
        fechaCreacion: this.getFechaSolo()
      });
    } catch (e) {
      console.error('Error guardarIngreso:', e);
      throw e;
    }
  }

  async actualizarIngreso(actualizado: Ingreso): Promise<void> {
    try {
      const { id, ...datos } = actualizado;
      const ref = doc(this.db, 'ingresos', id);
      await updateDoc(ref, { ...datos });
    } catch (e) {
      console.error('Error actualizarIngreso:', e);
      throw e;
    }
  }

  async eliminarIngreso(id: string): Promise<void> {
    try {
      await deleteDoc(doc(this.db, 'ingresos', id));
    } catch (e) {
      console.error('Error eliminarIngreso:', e);
      throw e;
    }
  }

  // ── Egresos ──────────────────────────────────────
  async getEgresos(): Promise<Egreso[]> {
    try {
      const q = query(
        collection(this.db, 'egresos'),
        orderBy('fechaCreacion', 'desc')
      );
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }) as Egreso);
    } catch (e) {
      console.error('Error getEgresos:', e);
      return [];
    }
  }

  async guardarEgreso(egreso: Egreso): Promise<void> {
    try {
      const { id, ...datos } = egreso;
      await addDoc(collection(this.db, 'egresos'), {
        ...datos,
        _id: id,
        fechaCreacion: this.getFechaSolo()
      });
    } catch (e) {
      console.error('Error guardarEgreso:', e);
      throw e;
    }
  }

  async actualizarEgreso(actualizado: Egreso): Promise<void> {
    try {
      const { id, ...datos } = actualizado;
      const ref = doc(this.db, 'egresos', id);
      await updateDoc(ref, { ...datos });
    } catch (e) {
      console.error('Error actualizarEgreso:', e);
      throw e;
    }
  }

  async eliminarEgreso(id: string): Promise<void> {
    try {
      await deleteDoc(doc(this.db, 'egresos', id));
    } catch (e) {
      console.error('Error eliminarEgreso:', e);
      throw e;
    }
  }

  // ── Temporadas ──────────────────────────────────────
  async getTemporadas(): Promise<Temporada[]> {
    try {
      const q = query(
        collection(this.db, 'temporadas'),
        orderBy('fechaCreacion', 'desc')
      );
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }) as Temporada);
    } catch (e) {
      console.error('Error getTemporadas:', e);
      return [];
    }
  }

  async guardarTemporada(temporada: Temporada): Promise<void> {
    try {
      const { id, ...datos } = temporada;
      await addDoc(collection(this.db, 'temporadas'), {
        ...datos,
        _id: id,
        fechaCreacion: this.getFechaSolo()
      });
    } catch (e) {
      console.error('Error guardarTemporada:', e);
      throw e;
    }
  }

  async actualizarTemporada(actualizado: Temporada): Promise<void> {
    try {
      const { id, ...datos } = actualizado;
      const ref = doc(this.db, 'temporadas', id);
      await updateDoc(ref, { ...datos });
    } catch (e) {
      console.error('Error actualizarTemporada:', e);
      throw e;
    }
  }

  async eliminarTemporada(id: string): Promise<void> {
    try {
      await deleteDoc(doc(this.db, 'temporadas', id));
    } catch (e) {
      console.error('Error eliminarTemporada:', e);
      throw e;
    }
  }

  // ── Partidos ──────────────────────────────────────
  async getPartidos(): Promise<Partido[]> {
    try {
      const q = query(
        collection(this.db, 'partidos'),
        orderBy('fechaCreacion', 'desc')
      );
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }) as Partido);
    } catch (e) {
      console.error('Error getPartidos:', e);
      return [];
    }
  }

  async guardarPartido(partido: Partido): Promise<void> {
    try {
      const { id, ...datos } = partido;
      await addDoc(collection(this.db, 'partidos'), {
        ...datos,
        _id: id,
        fechaCreacion: this.getFechaSolo()
      });
    } catch (e) {
      console.error('Error guardarPartido:', e);
      throw e;
    }
  }

  async actualizarPartido(actualizado: Partido): Promise<void> {
    try {
      const { id, ...datos } = actualizado;
      const ref = doc(this.db, 'partidos', id);
      await updateDoc(ref, { ...datos });
    } catch (e) {
      console.error('Error actualizarPartido:', e);
      throw e;
    }
  }

  async eliminarPartido(id: string): Promise<void> {
    try {
      await deleteDoc(doc(this.db, 'partidos', id));
    } catch (e) {
      console.error('Error eliminarPartido:', e);
      throw e;
    }
  }

  async testConexion(): Promise<boolean> {
    try {
      await getDocs(query(collection(this.db, 'ingresos'), orderBy('fechaCreacion')));
      return true;
    } catch {
      return false;
    }
  }

  // ── Clubes ──────────────────────────────────────

  async subirLogoClub(file: File, clubId: string): Promise<string> {
    const ext = file.name.split('.').pop() || 'png';
    const path = `clubes/${clubId}/logo-${Date.now()}.${ext}`;
    const storageRef = ref(this.storageFs, path);

    await uploadBytes(storageRef, file, { contentType: file.type });
    return await getDownloadURL(storageRef);
  }

  async getClubes(): Promise<Club[]> {
    try {
      const q = query(
        collection(this.db, 'clubes'), 
        orderBy('nombre', 'asc'));
      const snap = await getDocs(q);
      return snap.docs.map(d => {
        const data = d.data() as Omit<Club, 'id'>;
        return {
          id: d.id,
          ...data
        } as Club;
      });
    } catch (e) {
      console.error('Error getClubes:', e);
      return [];
    }
  }

  async guardarClub(club: Club): Promise<void> {
  try {
    const { id, ...datos } = club;
    const refDoc = doc(this.db, 'clubes', id);

    await setDoc(refDoc, {
      ...datos,
      creadoEn: club.creadoEn ?? this.getFechaSolo(),
      actualizadoEn: this.getFechaSolo()
    });
  } catch (e) {
    console.error('Error guardarClub:', e);
    throw e;
  }
}
  

  async actualizarClub(club: Club): Promise<void> {
  try {
    const { id, ...datos } = club;
    const refDoc = doc(this.db, 'clubes', id);

    await updateDoc(refDoc, {
      ...datos,
      actualizadoEn: this.getFechaSolo()
    });
  } catch (e) {
    console.error('Error actualizarClub:', e);
    throw e;
  }
}

  async eliminarClub(id: string): Promise<void> {
    try {
      await deleteDoc(doc(this.db, 'clubes', id));
    } catch (e) {
      console.error('Error eliminarClub:', e);
      throw e;
    }
  }
}