// The real flags of the 48 nations (and a few more countries), from the flag-icons package (MIT licence): one SVG
// each, loaded once when the game opens (loadFlagImages, called from main.js) so
// flags.js can paint them. Only these files end up in the build.
import ar from 'flag-icons/flags/4x3/ar.svg?url';
import br from 'flag-icons/flags/4x3/br.svg?url';
import uy from 'flag-icons/flags/4x3/uy.svg?url';
import co from 'flag-icons/flags/4x3/co.svg?url';
import ec from 'flag-icons/flags/4x3/ec.svg?url';
import py from 'flag-icons/flags/4x3/py.svg?url';
import cl from 'flag-icons/flags/4x3/cl.svg?url';
import pe from 'flag-icons/flags/4x3/pe.svg?url';
import fr from 'flag-icons/flags/4x3/fr.svg?url';
import de from 'flag-icons/flags/4x3/de.svg?url';
import es from 'flag-icons/flags/4x3/es.svg?url';
import gbEng from 'flag-icons/flags/4x3/gb-eng.svg?url';
import it from 'flag-icons/flags/4x3/it.svg?url';
import pt from 'flag-icons/flags/4x3/pt.svg?url';
import nl from 'flag-icons/flags/4x3/nl.svg?url';
import be from 'flag-icons/flags/4x3/be.svg?url';
import hr from 'flag-icons/flags/4x3/hr.svg?url';
import ch from 'flag-icons/flags/4x3/ch.svg?url';
import dk from 'flag-icons/flags/4x3/dk.svg?url';
import at from 'flag-icons/flags/4x3/at.svg?url';
import pl from 'flag-icons/flags/4x3/pl.svg?url';
import rs from 'flag-icons/flags/4x3/rs.svg?url';
import se from 'flag-icons/flags/4x3/se.svg?url';
import tr from 'flag-icons/flags/4x3/tr.svg?url';
import mx from 'flag-icons/flags/4x3/mx.svg?url';
import us from 'flag-icons/flags/4x3/us.svg?url';
import ca from 'flag-icons/flags/4x3/ca.svg?url';
import cr from 'flag-icons/flags/4x3/cr.svg?url';
import pa from 'flag-icons/flags/4x3/pa.svg?url';
import jm from 'flag-icons/flags/4x3/jm.svg?url';
import ma from 'flag-icons/flags/4x3/ma.svg?url';
import sn from 'flag-icons/flags/4x3/sn.svg?url';
import ng from 'flag-icons/flags/4x3/ng.svg?url';
import cm from 'flag-icons/flags/4x3/cm.svg?url';
import eg from 'flag-icons/flags/4x3/eg.svg?url';
import gh from 'flag-icons/flags/4x3/gh.svg?url';
import dz from 'flag-icons/flags/4x3/dz.svg?url';
import ci from 'flag-icons/flags/4x3/ci.svg?url';
import tn from 'flag-icons/flags/4x3/tn.svg?url';
import jp from 'flag-icons/flags/4x3/jp.svg?url';
import kr from 'flag-icons/flags/4x3/kr.svg?url';
import ir from 'flag-icons/flags/4x3/ir.svg?url';
import au from 'flag-icons/flags/4x3/au.svg?url';
import sa from 'flag-icons/flags/4x3/sa.svg?url';
import qa from 'flag-icons/flags/4x3/qa.svg?url';
import iq from 'flag-icons/flags/4x3/iq.svg?url';
import uz from 'flag-icons/flags/4x3/uz.svg?url';
import nz from 'flag-icons/flags/4x3/nz.svg?url';
import bo from 'flag-icons/flags/4x3/bo.svg?url';
import ve from 'flag-icons/flags/4x3/ve.svg?url';
import no from 'flag-icons/flags/4x3/no.svg?url';
import gbSct from 'flag-icons/flags/4x3/gb-sct.svg?url';
import ba from 'flag-icons/flags/4x3/ba.svg?url';
import cz from 'flag-icons/flags/4x3/cz.svg?url';
import cd from 'flag-icons/flags/4x3/cd.svg?url';
import za from 'flag-icons/flags/4x3/za.svg?url';
import cv from 'flag-icons/flags/4x3/cv.svg?url';

// Nation id (src/cup/nations.js) -> its flag file.
const FILES = {
  argentina: ar, brasil: br, uruguay: uy, colombia: co, ecuador: ec, paraguay: py, chile: cl, peru: pe,
  francia: fr, alemania: de, espana: es, inglaterra: gbEng, italia: it, portugal: pt, paisesbajos: nl,
  belgica: be, croacia: hr, suiza: ch, dinamarca: dk, austria: at, polonia: pl, serbia: rs, suecia: se,
  turquia: tr, mexico: mx, eeuu: us, canada: ca, costarica: cr, panama: pa, jamaica: jm, marruecos: ma,
  senegal: sn, nigeria: ng, camerun: cm, egipto: eg, ghana: gh, argelia: dz, costamarfil: ci, tunez: tn,
  japon: jp, corea: kr, iran: ir, australia: au, arabia: sa, qatar: qa, irak: iq, uzbekistan: uz,
  nzelanda: nz, noruega: no, escocia: gbSct, bosnia: ba, chequia: cz,
  congo: cd, sudafrica: za, caboverde: cv,
  // Not among the 48 nations: only for their clubs in the cups of America.
  bolivia: bo, venezuela: ve,
};

// The files are 4:3; they're drawn at this size before being cropped to the game's flags.
export const FLAG_SOURCE = { w: 640, h: 480 };

const images = {};

// Loads every flag; one that fails to load keeps the drawn version (flags.js).
export function loadFlagImages() {
  return Promise.all(Object.entries(FILES).map(([id, url]) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      images[id] = img;
      resolve();
    };
    img.onerror = () => resolve();
    img.src = url;
  })));
}

export function flagImage(id) {
  return images[id] ?? null;
}
