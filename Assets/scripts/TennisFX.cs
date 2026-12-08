using System.Collections;
using TMPro;
using UnityEngine;
using UnityEngine.Rendering;

/// <summary>
/// 코드로 생성하는 경기 연출 이펙트 모음 (별도 프리팹/텍스처 없이 동작).
/// - 셰이더가 빌드에서 빠지지 않도록 Resources/FX/FX_ParticleUnlit.mat 을 템플릿으로 사용
/// </summary>
public static class TennisFX
{
    // 파워샷 대표 색 (시안 + 골드)
    public static readonly Color PowerCyan = new Color(0.25f, 0.95f, 1f, 1f);
    public static readonly Color PowerGold = new Color(1f, 0.82f, 0.2f, 1f);
    public static readonly Color HitWarm = new Color(1f, 0.95f, 0.65f, 1f);

    private static Material glowMat;      // 가산 블렌딩 (빛나는 입자)
    private static Material confettiMat;  // 알파 블렌딩 (색종이)
    private static Texture2D softDotTex;
    private static Texture2D squareTex;
    private static FXRunner runner;

    private class FXRunner : MonoBehaviour { }

    private static FXRunner Runner
    {
        get
        {
            if (runner == null)
            {
                var go = new GameObject("TennisFX_Runner");
                Object.DontDestroyOnLoad(go);
                runner = go.AddComponent<FXRunner>();
            }
            return runner;
        }
    }

    // ------------------------------------------------------------------ 공용 리소스
    private static Texture2D SoftDot
    {
        get
        {
            if (softDotTex == null)
            {
                const int s = 64;
                softDotTex = new Texture2D(s, s, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp, name = "FX_SoftDot" };
                var px = new Color32[s * s];
                for (int y = 0; y < s; y++)
                    for (int x = 0; x < s; x++)
                    {
                        float dx = (x + 0.5f) / s * 2f - 1f, dy = (y + 0.5f) / s * 2f - 1f;
                        float d = Mathf.Sqrt(dx * dx + dy * dy);
                        float a = Mathf.Clamp01(1f - d);
                        a = a * a * (3f - 2f * a); // smoothstep
                        px[y * s + x] = new Color32(255, 255, 255, (byte)(a * 255));
                    }
                softDotTex.SetPixels32(px);
                softDotTex.Apply();
            }
            return softDotTex;
        }
    }

    private static Texture2D Square
    {
        get
        {
            if (squareTex == null)
            {
                squareTex = new Texture2D(4, 4, TextureFormat.RGBA32, false) { filterMode = FilterMode.Point, name = "FX_Square" };
                var px = new Color32[16];
                for (int i = 0; i < 16; i++) px[i] = new Color32(255, 255, 255, 255);
                squareTex.SetPixels32(px);
                squareTex.Apply();
            }
            return squareTex;
        }
    }

    private static Material CreateMaterial(bool additive, Texture2D tex)
    {
        Material template = Resources.Load<Material>("FX/FX_ParticleUnlit");
        Material m;
        if (template != null) m = new Material(template);
        else
        {
            Shader s = Shader.Find("Universal Render Pipeline/Particles/Unlit") ?? Shader.Find("Sprites/Default");
            m = new Material(s);
        }
        m.SetFloat("_Surface", 1f);
        m.SetFloat("_SrcBlend", (float)BlendMode.SrcAlpha);
        m.SetFloat("_DstBlend", additive ? (float)BlendMode.One : (float)BlendMode.OneMinusSrcAlpha);
        m.SetFloat("_ZWrite", 0f);
        m.SetFloat("_Cull", 0f);
        m.EnableKeyword("_SURFACE_TYPE_TRANSPARENT");
        m.renderQueue = (int)RenderQueue.Transparent;
        if (m.HasProperty("_BaseMap")) m.SetTexture("_BaseMap", tex);
        m.mainTexture = tex;
        if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", Color.white);
        return m;
    }

    private static Material GlowMat => glowMat != null ? glowMat : (glowMat = CreateMaterial(true, SoftDot));
    private static Material ConfettiMat => confettiMat != null ? confettiMat : (confettiMat = CreateMaterial(false, Square));

    private static ParticleSystem NewSystem(string name, Vector3 pos, Material mat, Transform parent = null)
    {
        var go = new GameObject(name);
        go.transform.position = pos;
        if (parent != null) go.transform.SetParent(parent, true);
        var ps = go.AddComponent<ParticleSystem>();
        ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);

        var main = ps.main;
        main.playOnAwake = false;
        main.loop = false;
        main.duration = 1f;
        main.simulationSpace = ParticleSystemSimulationSpace.World;
        main.stopAction = ParticleSystemStopAction.Destroy;
        main.maxParticles = 400;
        main.scalingMode = ParticleSystemScalingMode.Hierarchy;

        var em = ps.emission;
        em.rateOverTime = 0f;

        var shape = ps.shape;
        shape.enabled = false;

        var r = go.GetComponent<ParticleSystemRenderer>();
        r.sharedMaterial = mat;
        r.renderMode = ParticleSystemRenderMode.Billboard;
        r.shadowCastingMode = ShadowCastingMode.Off;
        r.receiveShadows = false;
        return ps;
    }

    private static void Burst(ParticleSystem ps, int count)
    {
        var em = ps.emission;
        em.SetBursts(new[] { new ParticleSystem.Burst(0f, (short)count) });
        ps.Play();
    }

    private static ParticleSystem.MinMaxGradient TwoColor(Color a, Color b) => new ParticleSystem.MinMaxGradient(a, b);

    private static void FadeOverLifetime(ParticleSystem ps, float shrinkTo = 0f)
    {
        var col = ps.colorOverLifetime;
        col.enabled = true;
        var g = new Gradient();
        g.SetKeys(
            new[] { new GradientColorKey(Color.white, 0f), new GradientColorKey(Color.white, 1f) },
            new[] { new GradientAlphaKey(1f, 0f), new GradientAlphaKey(0.9f, 0.5f), new GradientAlphaKey(0f, 1f) });
        col.color = g;

        var sol = ps.sizeOverLifetime;
        sol.enabled = true;
        sol.size = new ParticleSystem.MinMaxCurve(1f, AnimationCurve.Linear(0f, 1f, 1f, shrinkTo));
    }

    // ------------------------------------------------------------------ 타격
    /// <summary>모든 타격에 쓰는 작은 불꽃 튀김.</summary>
    public static void HitSpark(Vector3 pos, Color color, int count = 14)
    {
        var ps = NewSystem("FX_HitSpark", pos, GlowMat);
        var main = ps.main;
        main.startLifetime = new ParticleSystem.MinMaxCurve(0.12f, 0.28f);
        main.startSpeed = new ParticleSystem.MinMaxCurve(2f, 5.5f);
        main.startSize = new ParticleSystem.MinMaxCurve(0.03f, 0.07f);
        main.startColor = TwoColor(color, Color.white);
        var shape = ps.shape;
        shape.enabled = true;
        shape.shapeType = ParticleSystemShapeType.Sphere;
        shape.radius = 0.03f;
        FadeOverLifetime(ps);
        Burst(ps, count);
    }

    /// <summary>파워샷 발사 순간: 섬광 + 대형 불꽃 폭발.</summary>
    public static void PowerShotLaunch(Vector3 pos)
    {
        // 섬광 (큰 입자 한 개)
        var flash = NewSystem("FX_PowerFlash", pos, GlowMat);
        var fm = flash.main;
        // VR에서 눈앞 섬광이 너무 강하지 않도록 크기/밝기 제한 (슬로모션 중이라 실제로는 ~0.5초 보임)
        fm.startLifetime = 0.12f;
        fm.startSpeed = 0f;
        fm.startSize = 0.7f;
        fm.startColor = new Color(0.7f, 1f, 1f, 0.55f);
        FadeOverLifetime(flash, 2.2f);
        Burst(flash, 1);

        // 불꽃 폭발
        var ps = NewSystem("FX_PowerBurst", pos, GlowMat);
        var main = ps.main;
        main.startLifetime = new ParticleSystem.MinMaxCurve(0.25f, 0.6f);
        main.startSpeed = new ParticleSystem.MinMaxCurve(4f, 12f);
        main.startSize = new ParticleSystem.MinMaxCurve(0.05f, 0.16f);
        main.startColor = TwoColor(PowerCyan, PowerGold);
        main.gravityModifier = 0.3f;
        var shape = ps.shape;
        shape.enabled = true;
        shape.shapeType = ParticleSystemShapeType.Sphere;
        shape.radius = 0.05f;
        FadeOverLifetime(ps);
        Burst(ps, 70);
    }

    // ------------------------------------------------------------------ 공 꼬리 불꽃
    /// <summary>슈퍼 스매시/파워샷 공에 불꽃 꼬리를 켜고 끔. 공의 자식으로 한 번만 생성.</summary>
    public static void SetBallSparks(Transform ball, bool on)
    {
        if (ball == null) return;
        Transform existing = ball.Find("FX_BallSparks");
        ParticleSystem ps = existing != null ? existing.GetComponent<ParticleSystem>() : null;
        if (ps == null)
        {
            if (!on) return;
            ps = NewSystem("FX_BallSparks", ball.position, GlowMat, ball);
            var main = ps.main;
            main.loop = true;
            main.stopAction = ParticleSystemStopAction.None;
            main.startLifetime = new ParticleSystem.MinMaxCurve(0.2f, 0.45f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(0.2f, 1.2f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.05f, 0.13f);
            main.startColor = TwoColor(PowerCyan, PowerGold);
            var shape = ps.shape;
            shape.enabled = true;
            shape.shapeType = ParticleSystemShapeType.Sphere;
            shape.radius = 0.04f;
            var em = ps.emission;
            em.rateOverDistance = 28f;
            em.rateOverTime = 20f;
            FadeOverLifetime(ps);
        }
        if (on) ps.Play(); else ps.Stop(false, ParticleSystemStopBehavior.StopEmitting);
    }

    // ------------------------------------------------------------------ 바운스
    /// <summary>일반 바운스: 작은 먼지.</summary>
    public static void BounceDust(Vector3 pos)
    {
        var ps = NewSystem("FX_BounceDust", pos + Vector3.up * 0.02f, GlowMat);
        var main = ps.main;
        main.startLifetime = new ParticleSystem.MinMaxCurve(0.2f, 0.4f);
        main.startSpeed = new ParticleSystem.MinMaxCurve(0.4f, 1.2f);
        main.startSize = new ParticleSystem.MinMaxCurve(0.05f, 0.12f);
        main.startColor = new Color(1f, 1f, 1f, 0.35f);
        var shape = ps.shape;
        shape.enabled = true;
        shape.shapeType = ParticleSystemShapeType.Hemisphere;
        shape.radius = 0.05f;
        FadeOverLifetime(ps, 1.5f);
        Burst(ps, 8);
    }

    /// <summary>파워샷 착지: 바닥 충격파 링 + 불꽃 분수.</summary>
    public static void PowerBounceImpact(Vector3 pos)
    {
        Runner.StartCoroutine(ShockwaveRoutine(pos + Vector3.up * 0.03f, 2.4f, 0.4f, PowerCyan));

        var ps = NewSystem("FX_PowerImpact", pos + Vector3.up * 0.05f, GlowMat);
        var main = ps.main;
        main.startLifetime = new ParticleSystem.MinMaxCurve(0.35f, 0.8f);
        main.startSpeed = new ParticleSystem.MinMaxCurve(3f, 8f);
        main.startSize = new ParticleSystem.MinMaxCurve(0.05f, 0.14f);
        main.startColor = TwoColor(PowerGold, PowerCyan);
        main.gravityModifier = 1.2f;
        var shape = ps.shape;
        shape.enabled = true;
        shape.shapeType = ParticleSystemShapeType.Cone;
        shape.angle = 35f;
        shape.radius = 0.1f;
        shape.rotation = new Vector3(-90f, 0f, 0f); // 위쪽으로 분사
        FadeOverLifetime(ps);
        Burst(ps, 60);
    }

    private static IEnumerator ShockwaveRoutine(Vector3 pos, float maxRadius, float duration, Color color)
    {
        var go = new GameObject("FX_Shockwave");
        go.transform.position = pos;
        var lr = go.AddComponent<LineRenderer>();
        const int seg = 40;
        lr.useWorldSpace = false;
        lr.loop = true;
        lr.positionCount = seg;
        lr.shadowCastingMode = ShadowCastingMode.Off;
        lr.receiveShadows = false;
        lr.material = GlowMat;
        lr.alignment = LineAlignment.TransformZ;
        go.transform.rotation = Quaternion.Euler(90f, 0f, 0f); // 바닥에 눕힘
        for (int i = 0; i < seg; i++)
        {
            float a = i / (float)seg * Mathf.PI * 2f;
            lr.SetPosition(i, new Vector3(Mathf.Cos(a), Mathf.Sin(a), 0f));
        }

        float t = 0f;
        while (t < duration && go != null)
        {
            t += Time.unscaledDeltaTime;
            float k = Mathf.Clamp01(t / duration);
            float ease = 1f - (1f - k) * (1f - k);
            go.transform.localScale = Vector3.one * Mathf.Lerp(0.15f, maxRadius, ease);
            float w = Mathf.Lerp(0.18f, 0.02f, k);
            lr.startWidth = lr.endWidth = w;
            Color c = color; c.a = 1f - k;
            lr.startColor = lr.endColor = c;
            yield return null;
        }
        if (go != null) Object.Destroy(go);
    }

    // ------------------------------------------------------------------ 축하
    private static readonly Color[] ConfettiColors =
    {
        new Color(1f, 0.25f, 0.35f), new Color(1f, 0.8f, 0.15f), new Color(0.2f, 0.85f, 1f),
        new Color(0.45f, 1f, 0.4f), new Color(0.85f, 0.4f, 1f), Color.white
    };

    /// <summary>색종이 대포 (위쪽으로 분사 후 흩날림).</summary>
    public static void Confetti(Vector3 pos, int count = 120, float power = 1f)
    {
        var ps = NewSystem("FX_Confetti", pos, ConfettiMat);
        var main = ps.main;
        main.startLifetime = new ParticleSystem.MinMaxCurve(2.2f, 3.5f);
        main.startSpeed = new ParticleSystem.MinMaxCurve(5f * power, 10f * power);
        main.startSize3D = true;
        main.startSizeX = new ParticleSystem.MinMaxCurve(0.05f, 0.09f);
        main.startSizeY = new ParticleSystem.MinMaxCurve(0.08f, 0.14f);
        main.startSizeZ = 1f;
        main.startRotation = new ParticleSystem.MinMaxCurve(0f, Mathf.PI * 2f);
        main.gravityModifier = 0.55f;
        main.maxParticles = 600;
        var grad = new Gradient();
        var keys = new GradientColorKey[ConfettiColors.Length > 8 ? 8 : ConfettiColors.Length];
        for (int i = 0; i < keys.Length; i++) keys[i] = new GradientColorKey(ConfettiColors[i], i / (float)(keys.Length - 1));
        grad.SetKeys(keys, new[] { new GradientAlphaKey(1f, 0f), new GradientAlphaKey(1f, 1f) });
        grad.mode = GradientMode.Fixed;
        main.startColor = new ParticleSystem.MinMaxGradient(grad) { mode = ParticleSystemGradientMode.RandomColor };

        var shape = ps.shape;
        shape.enabled = true;
        shape.shapeType = ParticleSystemShapeType.Cone;
        shape.angle = 22f;
        shape.radius = 0.15f;
        shape.rotation = new Vector3(-90f, 0f, 0f);

        var rot = ps.rotationOverLifetime;
        rot.enabled = true;
        rot.z = new ParticleSystem.MinMaxCurve(-6f, 6f);

        var noise = ps.noise;
        noise.enabled = true;
        noise.strength = 0.6f;
        noise.frequency = 0.8f;

        var vel = ps.limitVelocityOverLifetime;
        vel.enabled = true;
        vel.limit = 3.5f;
        vel.dampen = 0.12f;

        var col = ps.colorOverLifetime;
        col.enabled = true;
        var fade = new Gradient();
        fade.SetKeys(new[] { new GradientColorKey(Color.white, 0f), new GradientColorKey(Color.white, 1f) },
                     new[] { new GradientAlphaKey(1f, 0f), new GradientAlphaKey(1f, 0.75f), new GradientAlphaKey(0f, 1f) });
        col.color = fade;

        var r = ps.GetComponent<ParticleSystemRenderer>();
        r.renderMode = ParticleSystemRenderMode.Billboard;
        Burst(ps, count);
    }

    /// <summary>코트 위 하늘에 연속 불꽃놀이.</summary>
    public static void Fireworks(Vector3 center, int bursts = 6, float spread = 6f)
    {
        Runner.StartCoroutine(FireworksRoutine(center, bursts, spread));
    }

    private static IEnumerator FireworksRoutine(Vector3 center, int bursts, float spread)
    {
        for (int i = 0; i < bursts; i++)
        {
            Vector3 p = center + new Vector3(Random.Range(-spread, spread), Random.Range(-1f, 2.5f), Random.Range(-spread * 0.6f, spread * 0.6f));
            Color c = Color.HSVToRGB(Random.value, 0.75f, 1f);

            var ps = NewSystem("FX_Firework", p, GlowMat);
            var main = ps.main;
            main.startLifetime = new ParticleSystem.MinMaxCurve(0.9f, 1.5f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(5f, 8f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.1f, 0.2f);
            main.startColor = TwoColor(c, Color.Lerp(c, Color.white, 0.5f));
            main.gravityModifier = 0.35f;
            var shape = ps.shape;
            shape.enabled = true;
            shape.shapeType = ParticleSystemShapeType.Sphere;
            shape.radius = 0.1f;
            var vel = ps.limitVelocityOverLifetime;
            vel.enabled = true;
            vel.limit = 2f;
            vel.dampen = 0.08f;
            FadeOverLifetime(ps, 0.3f);
            Burst(ps, 110);

            yield return new WaitForSecondsRealtime(Random.Range(0.25f, 0.45f));
        }
    }

    // ------------------------------------------------------------------ 팝업 텍스트
    /// <summary>플레이어 시야 앞에 튀어나오는 큰 글자 ("POINT!", "SMASH!" 등).</summary>
    public static void PopupText(string text, Color color, float distance = 2.4f, float scale = 1f, float heightOffset = 0.25f)
    {
        Camera cam = Camera.main;
        if (cam == null) return;
        Vector3 fwd = cam.transform.forward;
        fwd.y = 0f;
        if (fwd.sqrMagnitude < 0.001f) fwd = Vector3.forward;
        fwd.Normalize();
        Vector3 pos = cam.transform.position + fwd * distance + Vector3.up * heightOffset;
        Runner.StartCoroutine(PopupRoutine(text, color, pos, Quaternion.LookRotation(fwd), scale));
    }

    private static IEnumerator PopupRoutine(string text, Color color, Vector3 pos, Quaternion rot, float scale)
    {
        var go = new GameObject("FX_Popup_" + text);
        go.transform.SetPositionAndRotation(pos, rot);
        var tmp = go.AddComponent<TextMeshPro>();
        tmp.text = text;
        tmp.fontSize = 3.2f;
        tmp.fontStyle = FontStyles.Bold | FontStyles.Italic;
        tmp.alignment = TextAlignmentOptions.Center;
        tmp.textWrappingMode = TextWrappingModes.NoWrap;
        tmp.color = color;
        tmp.rectTransform.sizeDelta = new Vector2(10f, 2f);
        tmp.outlineWidth = 0.22f;
        tmp.outlineColor = new Color32(20, 10, 40, 255);
        tmp.enableVertexGradient = true;
        tmp.colorGradient = new VertexGradient(Color.white, Color.white, color, color);

        const float popIn = 0.16f, settle = 0.14f, hold = 0.75f, fadeOut = 0.4f;
        float t = 0f;
        while (go != null && t < popIn + settle + hold + fadeOut)
        {
            t += Time.unscaledDeltaTime;
            float s;
            if (t < popIn) s = Mathf.Lerp(0.1f, 1.3f, t / popIn);
            else if (t < popIn + settle) s = Mathf.Lerp(1.3f, 1f, (t - popIn) / settle);
            else s = 1f;
            go.transform.localScale = Vector3.one * s * scale;
            go.transform.position = pos + Vector3.up * Mathf.Max(0f, t - popIn) * 0.18f;

            float a = t > popIn + settle + hold ? 1f - (t - popIn - settle - hold) / fadeOut : 1f;
            tmp.alpha = Mathf.Clamp01(a);
            yield return null;
        }
        if (go != null) Object.Destroy(go);
    }
}
