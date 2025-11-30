import { motion } from "motion/react";
export default function CTA() {
  return (
    <section className="pt-10 pb-20 px-6 text-center">
      <div className="max-w-4xl mx-auto">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-5xl md:text-6xl font-bold mb-6"
        >
          Ready to Spin Up Your First Database?
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="text-xl text-muted-foreground mb-10"
        >
          Join thousands of developers who trust SpinDB for database management.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-10 py-5 bg-emerald-600 hover:bg-emerald-500 rounded-xl font-bold text-lg transition-all text-white shadow-lg shadow-emerald-600/25"
          >
            Get Started Free
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
}
