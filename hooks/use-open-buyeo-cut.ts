import { router } from "expo-router";
import { useRef } from "react";
import { Alert } from "react-native";
import { useCapturedPhotos } from "@/hooks/use-captured-photos";
import { useLanguage } from "@/hooks/use-language";
import { getSelfiePhotoOptions } from "@/lib/api/selfies";
import { getHiddenAlbumPhotoIdsSnapshot } from "@/lib/hidden-album-photos";

export const BUYEO_CUT_PHOTO_COUNT = 3;

const messages = {
  ko: ["부여세컷은 사진이 3장 이상 필요해요.", "사진 목록을 불러오지 못했어요."],
  en: ["Buyeo Cut requires at least 3 photos.", "Couldn't load the photo list."],
  ja: ["扶余3カットには写真が3枚以上必要です。", "写真一覧を読み込めませんでした。"],
  zh: ["扶余三连拍需要至少3张照片。", "无法加载照片列表。"],
};

export function countSelectablePhotos(
  local: readonly { id: string; serverSelfiePhotoId?: number }[],
  remote: readonly { selfiePhotoId: number }[],
  hidden: ReadonlySet<number>,
): number {
  const ids = new Set(remote.filter((photo) => !hidden.has(photo.selfiePhotoId))
    .map((photo) => `server:${photo.selfiePhotoId}`));
  for (const photo of local) {
    const id = photo.serverSelfiePhotoId;
    if (id === undefined) ids.add(`local:${photo.id}`);
    else if (!hidden.has(id)) ids.add(`server:${id}`);
  }
  return ids.size;
}

export function useOpenBuyeoCut() {
  const { locale } = useLanguage();
  const { photosByLocation } = useCapturedPhotos();
  const opening = useRef(false);

  return async (collectionItemId?: number | null) => {
    if (opening.current) return;
    opening.current = true;
    try {
      const { selfiePhotos } = await getSelfiePhotoOptions({ locale });
      const count = countSelectablePhotos(
        Object.values(photosByLocation).flat(), selfiePhotos, getHiddenAlbumPhotoIdsSnapshot(),
      );
      if (count < BUYEO_CUT_PHOTO_COUNT) {
        Alert.alert(messages[locale][0]);
        return;
      }
      router.push({
        pathname: "/buyeo-cut",
        params: collectionItemId == null ? {} : { collectionItemId: String(collectionItemId) },
      });
    } catch {
      Alert.alert(messages[locale][1]);
    } finally {
      opening.current = false;
    }
  };
}
