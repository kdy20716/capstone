using UnityEngine;

/// <summary>
/// VR 컨트롤러 모델 대신 "손" 모델을 보여줍니다.
/// - Resources/Hands 의 XR Hands 손 메시를 각 컨트롤러 아래에 붙이고
/// - 손가락 관절을 굽혀 라켓(오른손) / 가볍게 쥔 주먹(왼손) 포즈를 만듭니다.
/// - 컨트롤러 시각 모델(… Controller Visual)은 숨깁니다. (입력/레이저/라켓은 그대로)
/// </summary>
public class VRHandVisuals : MonoBehaviour
{
    [Header("손 색상")]
    public Color skinColor = new Color(0.96f, 0.78f, 0.66f, 1f);
    [Range(0f, 1f)] public float smoothness = 0.35f;

    [Header("카메라")]
    [Tooltip("손이 얼굴 가까이 와도 잘리지 않도록 하는 카메라 near clip (m)")]
    public float nearClip = 0.03f;

    [Header("손목 밴드")]
    public bool showWristband = false;
    public Color wristbandColor = new Color(0.1f, 0.75f, 0.95f, 1f);
    public Vector3 wristbandSize = new Vector3(0.07f, 0.03f, 0.06f); // 실린더: x/z 지름, y 반길이
    public Vector3 wristbandOffset = new Vector3(0f, 0.004f, -0.03f);

    [Header("쥐는 자세 (컨트롤러 기준)")]
    [Tooltip("라켓 손잡이가 향하는 방향(컨트롤러 로컬). 라켓 헤드 쪽")]
    public Vector3 handleAxis = new Vector3(-0.08f, 0.36f, 0.93f);
    [Tooltip("손잡이 중심(컨트롤러 로컬)")]
    public Vector3 gripCenter = new Vector3(0f, -0.02f, -0.03f);
    [Tooltip("손잡이가 손바닥을 대각선으로 가로지르는 각도")]
    public float diagonalAngle = 37f;
    [Tooltip("손등이 향하는 방향 (x: 바깥쪽, y: 위쪽)")]
    public Vector2 backOfHandTilt = new Vector2(0.75f, 0.65f);
    [Tooltip("손잡이 반지름만큼 손바닥을 띄우는 거리")]
    public float palmOffset = 0.022f;

    [Header("손가락 굽힘 (도)")]
    public Vector3 rightCurl = new Vector3(70f, 85f, 45f);   // proximal, intermediate, distal
    public Vector3 leftCurl = new Vector3(45f, 55f, 30f);
    public Vector2 thumbCurl = new Vector2(25f, 30f);         // proximal, distal

    private Transform leftHand, rightHand;
    private static Material sharedSkin;

    public static VRHandVisuals Ensure(GameObject rig)
    {
        if (rig == null) return null;
        var existing = rig.GetComponent<VRHandVisuals>();
        if (existing != null) return existing;
        return rig.AddComponent<VRHandVisuals>();
    }

    void Start()
    {
        Transform offset = transform.Find("Camera Offset");
        if (offset == null) return;

        // 카메라 near clip 이 0.21m 로 너무 멀어 얼굴 가까이 온 손/손목이 잘려 보였음 → VR 권장값으로
        Camera cam = offset.GetComponentInChildren<Camera>(true);
        if (cam != null && cam.nearClipPlane > nearClip) cam.nearClipPlane = nearClip;
        leftHand = Attach(offset.Find("Left Controller"), "Hands/LeftHand", false);
        rightHand = Attach(offset.Find("Right Controller"), "Hands/RightHand", true);
    }

    private Transform Attach(Transform controller, string resPath, bool isRight)
    {
        if (controller == null) return null;

        // 컨트롤러 모델 숨기기
        foreach (Transform child in controller)
        {
            if (child.name.Contains("Controller Visual")) child.gameObject.SetActive(false);
        }

        GameObject prefab = Resources.Load<GameObject>(resPath);
        if (prefab == null)
        {
            Debug.LogWarning("[VRHandVisuals] 손 모델을 찾을 수 없음: " + resPath);
            return null;
        }

        GameObject hand = Instantiate(prefab, controller);
        hand.name = isRight ? "VR_RightHand" : "VR_LeftHand";

        foreach (var r in hand.GetComponentsInChildren<Renderer>(true))
        {
            r.sharedMaterial = GetSkinMaterial();
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.On;
            if (r is SkinnedMeshRenderer smr) smr.updateWhenOffscreen = true;
        }

        PoseFingers(hand.transform, isRight);
        PlaceHand(hand.transform, isRight);
        if (showWristband) AddWristband(hand.transform, isRight);
        return hand.transform;
    }

    private Material GetSkinMaterial()
    {
        if (sharedSkin != null) return sharedSkin;
        Shader sh = Shader.Find("Universal Render Pipeline/Lit");
        if (sh == null) sh = Shader.Find("Standard");
        sharedSkin = new Material(sh) { name = "VR_HandSkin" };
        sharedSkin.SetColor("_BaseColor", skinColor);
        sharedSkin.SetColor("_Color", skinColor);
        sharedSkin.SetFloat("_Smoothness", smoothness);
        // 어두운 경기장에서 손등/그늘진 면이 새까맣게 보이지 않도록 약한 자체 발광
        sharedSkin.EnableKeyword("_EMISSION");
        sharedSkin.SetColor("_EmissionColor", skinColor * 0.22f);
        return sharedSkin;
    }

    // 손 모델의 잘린 손목 단면을 가리는 테니스 손목 밴드
    private void AddWristband(Transform hand, bool isRight)
    {
        Transform wrist = FindDeep(hand, isRight ? "R_Wrist" : "L_Wrist");
        if (wrist == null) return;
        GameObject band = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
        band.name = "Wristband";
        var col = band.GetComponent<Collider>();
        if (col != null) Destroy(col); // 공·라켓 물리에 영향 없도록
        band.transform.SetParent(hand, false);
        band.transform.localPosition = hand.InverseTransformPoint(wrist.position) + wristbandOffset;
        band.transform.localRotation = Quaternion.Euler(90f, 0f, 0f); // 실린더 축(Y) → 팔 방향(Z)
        band.transform.localScale = wristbandSize;
        Shader sh = Shader.Find("Universal Render Pipeline/Lit");
        var mat = new Material(sh != null ? sh : Shader.Find("Standard")) { name = "VR_Wristband" };
        mat.SetColor("_BaseColor", wristbandColor);
        mat.SetColor("_Color", wristbandColor);
        mat.SetFloat("_Smoothness", 0.1f);
        mat.EnableKeyword("_EMISSION");
        mat.SetColor("_EmissionColor", wristbandColor * 0.2f);
        band.GetComponent<Renderer>().sharedMaterial = mat;
    }

    // 손잡이 축/손바닥 방향에 맞춰 손 루트의 위치·회전을 계산
    private void PlaceHand(Transform hand, bool isRight)
    {
        Vector3 axis = handleAxis;
        if (!isRight) axis.x = -axis.x;
        axis.Normalize();

        // 손등(+Y)이 바깥-위쪽(오른손: +X+Y, 왼손: -X+Y)을 향하고, 손잡이가 +Z 로 정렬된 프레임
        // (1인칭 시점에서 손바닥보다 손등·주먹이 보이도록)
        Vector3 backOfHand = new Vector3(isRight ? backOfHandTilt.x : -backOfHandTilt.x, backOfHandTilt.y, 0f).normalized;
        Quaternion frame = Quaternion.LookRotation(axis, backOfHand);
        // 손잡이는 손바닥을 대각선으로 지나감 (새끼손가락 아래 → 검지 쪽)
        Quaternion diagonal = Quaternion.Euler(0f, isRight ? diagonalAngle : -diagonalAngle, 0f);
        Quaternion rot = frame * diagonal;

        Vector3 center = gripCenter;
        if (!isRight) center.x = -center.x;

        Transform palm = FindDeep(hand, isRight ? "R_Palm" : "L_Palm");
        Vector3 palmLocal = palm != null ? hand.InverseTransformPoint(palm.position) : new Vector3(0f, 0f, -0.03f);

        // 손바닥 법선(-Y) 반대 방향으로 손잡이 반지름만큼 띄움
        Vector3 palmNormal = rot * Vector3.down;
        Vector3 palmPos = center - palmNormal * palmOffset;

        hand.localRotation = rot;
        hand.localPosition = palmPos - rot * palmLocal;
        hand.localScale = Vector3.one;
    }

    private void PoseFingers(Transform hand, bool isRight)
    {
        string p = isRight ? "R_" : "L_";
        Vector3 curl = isRight ? rightCurl : leftCurl;
        foreach (string f in new[] { "Index", "Middle", "Ring", "Little" })
        {
            Bend(hand, p + f + "Proximal", curl.x);
            Bend(hand, p + f + "Intermediate", curl.y);
            Bend(hand, p + f + "Distal", curl.z);
        }
        Bend(hand, p + "ThumbProximal", thumbCurl.x);
        Bend(hand, p + "ThumbDistal", thumbCurl.y);
    }

    private static void Bend(Transform root, string bone, float degrees)
    {
        Transform t = FindDeep(root, bone);
        if (t != null) t.localRotation = t.localRotation * Quaternion.Euler(degrees, 0f, 0f);
    }

    private static Transform FindDeep(Transform root, string name)
    {
        if (root.name == name) return root;
        foreach (Transform c in root)
        {
            Transform r = FindDeep(c, name);
            if (r != null) return r;
        }
        return null;
    }
}
