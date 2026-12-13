using UnityEngine;

namespace VampPon.UnitySpike.Runtime.Visuals
{
    /// <summary>
    /// 背景を元の縦横比のまま、カメラの画面を覆う最小の大きさに合わせる。
    /// カメラの揺れで端が見えないよう、揺れの最大幅だけ余白を足す。
    /// </summary>
    [RequireComponent(typeof(SpriteRenderer))]
    public sealed class StageBackgroundCameraFit : MonoBehaviour
    {
        private SpriteRenderer spriteRenderer;
        private Camera targetCamera;
        private float fittedAspect;
        private float fittedOrthographicSize;

        public void Initialize(Camera camera)
        {
            spriteRenderer = GetComponent<SpriteRenderer>();
            targetCamera = camera;
            Fit();
        }

        private void LateUpdate()
        {
            if (targetCamera != null &&
                (targetCamera.aspect != fittedAspect || targetCamera.orthographicSize != fittedOrthographicSize))
            {
                Fit();
            }
        }

        private void Fit()
        {
            fittedAspect = targetCamera.aspect;
            fittedOrthographicSize = targetCamera.orthographicSize;
            spriteRenderer.size = CalculateCoverSize(
                spriteRenderer.sprite.rect.size, fittedOrthographicSize, fittedAspect, U3CameraImpulseController.MaxStrength);
        }

        public static Vector2 CalculateCoverSize(Vector2 spriteSize, float orthographicSize, float aspect, float margin)
        {
            var height = (orthographicSize + margin) * 2f;
            var width = (orthographicSize * aspect + margin) * 2f;
            return spriteSize * Mathf.Max(width / spriteSize.x, height / spriteSize.y);
        }
    }
}
