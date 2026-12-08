import { EVIDENCE_OBJECTS, evidenceObjectSrc, type EvidenceObject } from '@/data/assets';

/**
 * 물건 그림. 늘릴 띠(stretch)가 있는 물건(휴대폰·종이)은 다섯 조각으로 나눠 [a, b]·[c, d] 띠만 늘린다:
 * 넓혀도 양 끝 테두리와 가운데(클립·노치)는 찌그러지지 않는다 (evidence.css .evidence-art).
 * 없는 물건(녹음기·노트북)은 그림 한 장.
 */
export function ObjectArt({ object }: { object: EvidenceObject }) {
  if (!EVIDENCE_OBJECTS[object].stretch) {
    return <img className="pixelated" src={evidenceObjectSrc(object)} alt="" draggable={false} />;
  }
  return (
    <span className="evidence-art pixelated" aria-hidden="true">
      <span className="art-l" />
      <span className="art-f1" />
      <span className="art-c" />
      <span className="art-f2" />
      <span className="art-r" />
    </span>
  );
}
