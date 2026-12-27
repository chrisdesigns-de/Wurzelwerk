package de.chrisdesigns.wurzelwerk

import android.content.Context
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.enableEdgeToEdge
import androidx.core.view.WindowInsetsCompat

/** Kleine Helfer für die nativen Bildschirme im Stil der Web-App (dunkel, grüner Akzent). */
object Ui {
    const val BG = 0xFF121413.toInt()
    const val CARD = 0xFF1A1D1B.toInt()
    const val BORDER = 0xFF343A36.toInt()
    const val TEXT = 0xFFECEFEB.toInt()
    const val MUTED = 0xFFA3ACA5.toInt()
    const val PRIMARY = 0xFF8CBF7F.toInt()
    const val ON_PRIMARY = 0xFF101410.toInt()
    const val SOFT = 0xFF2A2F2B.toInt()
    const val DANGER = 0xFFE5735F.toInt()

    /**
     * Ab Android 15 zeichnen Apps immer randlos (bis unter Status- und Navigationsleiste).
     * Diese Funktion setzt den Inhalt und hält ihn mit Abständen von den Systemleisten,
     * Kameraausschnitten und der Tastatur fern.
     */
    fun setContent(activity: androidx.activity.ComponentActivity, view: View, background: Int = BG) {
        val frame = android.widget.FrameLayout(activity).apply {
            setBackgroundColor(background)
            addView(view, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        }
        androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(frame) { v, insets ->
            val i = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime()
            )
            v.setPadding(i.left, i.top, i.right, i.bottom)
            androidx.core.view.WindowInsetsCompat.CONSUMED
        }
        activity.setContentView(frame)
    }

    /** Randlose Darstellung mit hellen Symbolen auf den dunklen Systemleisten */
    fun edgeToEdge(activity: androidx.activity.ComponentActivity) {
        activity.enableEdgeToEdge(
            androidx.activity.SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
            androidx.activity.SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
        )
    }

    fun dp(ctx: Context, v: Int) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), ctx.resources.displayMetrics).toInt()

    fun bg(color: Int, radius: Float, ctx: Context, stroke: Int? = null) = GradientDrawable().apply {
        setColor(color)
        cornerRadius = dp(ctx, radius.toInt()).toFloat()
        if (stroke != null) setStroke(dp(ctx, 1), stroke)
    }

    /** Knöpfe nebeneinander: bei großer Systemschrift einzeilig und automatisch verkleinert */
    fun fitOneLine(v: View, maxSp: Int = 16) {
        if (v !is TextView) return
        v.maxLines = 1
        androidx.core.widget.TextViewCompat.setAutoSizeTextTypeUniformWithConfiguration(v, 9, maxSp, 1, TypedValue.COMPLEX_UNIT_SP)
    }

    fun column(ctx: Context, padding: Int = 16) = LinearLayout(ctx).apply {
        orientation = LinearLayout.VERTICAL
        val p = dp(ctx, padding)
        setPadding(p, p, p, p)
    }

    /** Runder Zurück-Knopf wie in der Weboberfläche; führt zum selben Ziel wie die Zurück-Geste */
    fun backButton(activity: androidx.activity.ComponentActivity) = android.widget.ImageButton(activity).apply {
        setImageResource(R.drawable.ic_back)
        scaleType = android.widget.ImageView.ScaleType.CENTER
        background = bg(SOFT, 22f, activity)
        contentDescription = tr("Zurück")
        stateListAnimator = null
        setOnClickListener { activity.onBackPressedDispatcher.onBackPressed() }
        layoutParams = LinearLayout.LayoutParams(dp(activity, 44), dp(activity, 44)).apply { marginEnd = dp(activity, 10) }
    }

    /** Kopfzeile wie in der Weboberfläche: Zurück-Pfeil, Unterzeile, Titel */
    fun header(activity: androidx.activity.ComponentActivity, title: String, sub: String) = LinearLayout(activity).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        addView(backButton(activity))
        addView(LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            addView(text(activity, sub, 13f, MUTED).apply { layoutParams = lp(activity) })
            addView(title(activity, title).apply { layoutParams = lp(activity) })
        })
        layoutParams = lp(activity, bottom = 14)
    }

    fun title(ctx: Context, text: String, size: Float = 26f) = TextView(ctx).apply {
        this.text = text
        setTextColor(TEXT)
        textSize = size
        setTypeface(typeface, Typeface.BOLD)
        layoutParams = lp(ctx, bottom = 8)
    }

    fun text(ctx: Context, text: String, size: Float = 15f, color: Int = TEXT, bold: Boolean = false) = TextView(ctx).apply {
        this.text = text
        setTextColor(color)
        textSize = size
        if (bold) setTypeface(typeface, Typeface.BOLD)
        setLineSpacing(0f, 1.2f)
        layoutParams = lp(ctx, bottom = 6)
    }

    fun label(ctx: Context, text: String) = TextView(ctx).apply {
        this.text = text.uppercase()
        setTextColor(MUTED)
        textSize = 12f
        letterSpacing = 0.06f
        setTypeface(typeface, Typeface.BOLD)
        layoutParams = lp(ctx, top = 16, bottom = 6)
    }

    fun card(ctx: Context) = LinearLayout(ctx).apply {
        orientation = LinearLayout.VERTICAL
        background = bg(CARD, 18f, ctx, BORDER)
        val p = dp(ctx, 16)
        setPadding(p, p, p, p)
        layoutParams = lp(ctx, bottom = 12)
    }

    fun button(ctx: Context, text: String, primary: Boolean = false, danger: Boolean = false, onClick: (View) -> Unit) = Button(ctx).apply {
        this.text = text
        isAllCaps = false
        textSize = 16f
        setTypeface(typeface, Typeface.BOLD)
        setTextColor(if (primary) ON_PRIMARY else if (danger) 0xFFFFFFFF.toInt() else TEXT)
        background = bg(if (primary) PRIMARY else if (danger) 0xFFB3261E.toInt() else SOFT, 14f, ctx)
        minHeight = dp(ctx, 50)
        stateListAnimator = null
        setOnClickListener(onClick)
        layoutParams = lp(ctx, bottom = 10)
    }

    fun input(ctx: Context, hint: String, value: String = "", multiline: Boolean = false, phone: Boolean = false) = EditText(ctx).apply {
        this.hint = hint
        setText(value)
        setTextColor(TEXT)
        setHintTextColor(MUTED)
        textSize = 16f
        background = bg(BG, 12f, ctx, BORDER)
        val p = dp(ctx, 12)
        setPadding(p, p, p, p)
        inputType = when {
            phone -> InputType.TYPE_CLASS_PHONE
            multiline -> InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
            else -> InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
        }
        if (multiline) { minLines = 2; gravity = Gravity.TOP or Gravity.START }
        layoutParams = lp(ctx, bottom = 10)
    }

    fun lp(ctx: Context, top: Int = 0, bottom: Int = 0, width: Int = ViewGroup.LayoutParams.MATCH_PARENT) =
        LinearLayout.LayoutParams(width, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
            topMargin = dp(ctx, top); bottomMargin = dp(ctx, bottom)
        }
}
