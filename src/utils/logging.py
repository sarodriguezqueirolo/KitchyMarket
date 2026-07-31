import structlog
import logging
import sys
import os


def setup_logging():
    """
    Configura structlog para salida JSON estructurada por stdout.
    Integra con el logging estándar de Python.
    """

    log_level = os.getenv("LOG_LEVEL", "INFO").upper()

    # Procesadores de structlog para formatear el log
    processors = [
        structlog.contextvars.merge_contextvars,
        structlog.processors.add_log_level,
        structlog.processors.StackInfoRenderer(),
        structlog.dev.set_exc_info,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.JSONRenderer(),  # Salida en formato JSON
    ]

    structlog.configure(
        processors=processors,
        logger_factory=structlog.PrintLoggerFactory(),
        cache_logger_on_first_use=True,
    )

    # También configuramos el logging estándar para que use structlog si es necesario
    logging.basicConfig(
        format="%(message)s",
        stream=sys.stdout,
        level=getattr(logging, log_level, logging.INFO),
    )
