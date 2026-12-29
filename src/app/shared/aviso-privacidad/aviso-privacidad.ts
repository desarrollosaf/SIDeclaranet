import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

// Texto del aviso de privacidad, tomado tal cual del Declaranet anterior (modal_terminos).
// Es contenido estático y de confianza; se muestra con [innerHTML] (Angular lo sanea).
export const AVISO_PRIVACIDAD_HTML = `
    <div>
        <p><strong>Direcci&oacute;n de Situaci&oacute;n Patrimonial</strong></p>
        <p><strong>Sistema &ldquo;Declara Legis net&rdquo;</strong></p>
        <p><strong>CBDP8321ALCL0073</strong></p>
    </div>
    <p>La Direcci&oacute;n de Situaci&oacute;n Patrimonial a trav&eacute;s del Departamento de
        Registro Patrimonial es el &aacute;rea responsable de dar tratamiento a los datos personales
        que se recaban a trav&eacute;s de su Sistema de Datos Personales.</p>
    <p>Una vez recabados, los datos personales son concentrados en la plataforma denominada &ldquo;Sistema
        Declara Legis net&rdquo;, y los cuales son tratados de conformidad con lo dispuesto por la
        Ley de Protecci&oacute;n de Datos Personales en Posesi&oacute;n de Sujetos Obligados del
        Estado de M&eacute;xico y Municipios y dem&aacute;s normatividad que resulte aplicable.</p>
    <p>Por lo anterior y de conformidad con el art&iacute;culo 31 de la Ley de Protecci&oacute;n de
        Datos Personales en Posesi&oacute;n de Sujetos Obligados del Estado de M&eacute;xico y
        Municipios, se da a conocer el presente Aviso de Privacidad para toda persona f&iacute;sica
        cuya relaci&oacute;n con la Direcci&oacute;n implique que deban proporcionar sus datos
        personales</p>
    <p><strong>I. Denominaci&oacute;n del Responsable.</strong></p>
    <ul>
        <li><p>Poder Legislativo del Estado Libre y Soberano de M&eacute;xico.</p></li>
    </ul>
    <p><strong>II. El nombre y cargo del administrador, as&iacute; como el &aacute;rea o unidad
            administrativa a la que se encuentra adscrito.</strong></p>
    <ul>
        <li><p>Nombre: M. en D. Karla Gonz&aacute;lez Pi&ntilde;a</p></li>
        <li><p>Cargo: Jefa de Departamento de Registro Patrimonial</p></li>
        <li><p>&Aacute;rea de Adscripci&oacute;n: Direcci&oacute;n de Situaci&oacute;n Patrimonial
                de la Contralor&iacute;a del Poder Legislativo</p>
        </li>
    </ul>
    <p><strong>III. El nombre del sistema de datos personales al que ser&aacute;n incorporados los
            datos personales.</strong></p>
    <ul>
        <li><p><strong>Declara Legis net</strong></p></li>
    </ul>
    <p>La c&eacute;dula de base de datos personales se encuentra debidamente registrada ante el
        Infoem, con el folio:<strong> (</strong><strong>CBDP8321ALCL0073)</strong></p>
    <p><strong>IV. Los datos personales que ser&aacute;n sometidos a tratamiento, identificando los
            que son sensibles.</strong></p>
    <p>Con el objeto de cumplir las finalidades previamente establecidas en el sistema de datos
        personales, se podr&aacute; llevar a cabo el uso de los siguientes datos personales</p>
    <p><strong>Datos generales</strong></p>
    <ul>
        <li>Nombre (s)</li>
        <li>Primer apellido</li>
        <li>Segundo apellido</li>
        <li>CURP</li>
        <li>RFC</li>
        <li>Homoclave</li>
        <li>Correo institucional</li>
        <li>N&uacute;mero telef&oacute;nico de casa</li>
        <li>N&uacute;mero de celular personal</li>
        <li>Estado Civil/Situaci&oacute;n personal</li>
        <li>R&eacute;gimen matrimonial</li>
        <li>Pa&iacute;s de nacimiento</li>
        <li>Nacionalidad</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Domicilio del declarante</strong></p>
    <ul>
        <li>Calle</li>
        <li>N&uacute;mero exterior</li>
        <li>N&uacute;mero interior/Piso</li>
        <li>Colonia/Localidad</li>
        <li>Entidad federativa</li>
        <li>Municipio/Alcald&iacute;a</li>
        <li>C&oacute;digo Postal</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Datos curriculares del declarante</strong></p>
    <ul>
        <li>Carrera o &aacute;rea de conocimiento</li>
        <li>Nivel</li>
        <li>Instituci&oacute;n educativa</li>
        <li>Estatus</li>
        <li>Documento obtenido</li>
        <li>Fecha de obtenci&oacute;n de documento</li>
        <li>Lugar donde se ubica</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Datos del empleo cargo o comisión</strong></p>
    <ul>
        <li>Nivel/Orden de gobierno</li>
        <li>&Aacute;mbito p&uacute;blico</li>
        <li>Nombre del Ente p&uacute;blico</li>
        <li>&Aacute;rea de adscripci&oacute;n</li>
        <li>Empleo, cargo o comisi&oacute;n</li>
        <li>&iquest;Est&aacute; contratado por honorarios?</li>
        <li>Nivel del empleo, cargo o comisi&oacute;n</li>
        <li>Fecha de toma de posesi&oacute;n del empleo, cargo o comisi&oacute;n</li>
        <li>Especifique funci&oacute;n principal</li>
        <li>Tel&eacute;fono de oficina y extensi&oacute;n</li>
        <li>Domicilio del empleo, cargo o comisi&oacute;n</li>
        <li>Calle</li>
        <li>N&uacute;mero exterior</li>
        <li>N&uacute;mero interior/Piso</li>
        <li>Colonia/Localidad</li>
        <li>Entidad federativa</li>
        <li>Municipio/Alcald&iacute;a</li>
        <li>C&oacute;digo Postal</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Experiencia laboral</strong></p>
    <ul>
        <li>&Aacute;mbito/Sector en el que laboraste</li>
        <li>Nivel/Orden de gobierno</li>
        <li>&Aacute;mbito p&uacute;blico</li>
        <li>Nombre del Ente p&uacute;blico</li>
        <li>&Aacute;rea de adscripci&oacute;n</li>
        <li>Empleo, cargo o comisi&oacute;n</li>
        <li>Especifique funci&oacute;n principal</li>
        <li>Fecha de ingreso al puesto</li>
        <li>Fecha de egreso</li>
        <li>Lugar en donde se ubica</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Datos de la pareja</strong></p>
    <ul>
        <li>Nombre (s)</li>
        <li>Primer apellido</li>
        <li>Segundo apellido</li>
        <li>Fecha de nacimiento</li>
        <li>RFC</li>
        <li>Parentesco o relaci&oacute;n con el declarante</li>
        <li>&iquest;Es ciudadano extranjero?</li>
        <li>CURP</li>
        <li>&iquest;Es dependiente econ&oacute;mico?</li>
        <li>&iquest;Habita en el domicilio del declarante?</li>
        <li>Lugar donde reside</li>
        <li>Domicilio de la pareja</li>
        <li>Calle</li>
        <li>N&uacute;mero exterior</li>
        <li>N&uacute;mero interior/Piso</li>
        <li>Colonia/Localidad</li>
        <li>Entidad federativa</li>
        <li>Municipio/Alcald&iacute;a</li>
        <li>C&oacute;digo Postal</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Datos del dependiente econ&Oacute;mico </strong></p>
    <ul>
        <li>Nombre (s)</li>
        <li>Primer apellido</li>
        <li>Segundo apellido</li>
        <li>Fecha de nacimiento</li>
        <li>RFC</li>
        <li>Parentesco o relaci&oacute;n con el declarante</li>
        <li>&iquest;Es ciudadano extranjero?</li>
        <li>CURP</li>
        <li>&iquest;Habita en el domicilio del declarante?</li>
        <li>Lugar donde reside</li>
        <li>Domicilio del dependiente econ&oacute;mico</li>
        <li>Calle</li>
        <li>N&uacute;mero exterior</li>
        <li>N&uacute;mero interior/Piso</li>
        <li>Colonia/Localidad</li>
        <li>Entidad federativa</li>
        <li>Municipio/Alcald&iacute;a</li>
        <li>C&oacute;digo Postal</li>
        <li>Actividad laboral del dependiente econ&oacute;mico</li>
        <li>Sector laboral</li>
        <li>Tipo de empleador</li>
        <li>Nombre del empleador</li>
        <li>RFC</li>
        <li>Empleo o cargo</li>
        <li>Fecha de ingreso al empleo</li>
        <li>Sector al que pertenece</li>
        <li>Salario mensual neto</li>
        <li>&iquest;Es proveedor o contratista del gobierno?</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Ingresos netos del declarante, pareja y/o dependientes
        econ&Oacute;micos </strong></p>
    <p>I. REMUNERACI&Oacute;N MENSUAL NETO DEL DECLARANTE POR SU CARGO P&Uacute;BLICO (POR CONCEPTO
        DE SUELDOS, HONORARIOS, COMPENSACIONES, BONOS Y OTRAS PRESTACIONES) (Cantidades netas despu&eacute;s
        de impuestos)</p>
    <p>II. OTROS INGRESOS DEL DECLARANTE (SUMA DEL II.1 AL II.4).</p>
    <p> II.1. Por actividad industrial, comercial y/o empresarial (Despu&eacute;s de
        impuestos).</p>
    <p>Nombre o raz&oacute;n social</p>
    <p>Tipo de negocio</p>
    <p> II.2. Por actividad financiera (rendimientos o ganancias) (Despu&eacute;s de impuestos).</p>
    <p>Tipo de instrumento que gener&oacute; el rendimiento o ganancia</p>
    <p> II.3. Por servicios profesionales, consejos, consultor&iacute;as y/o asesor&iacute;as (Despu&eacute;s
        de impuestos).</p>
    <p>Tipo de servicio prestado</p>
    <p> II.4. Otros ingresos no considerados a los anteriores (Despu&eacute;s de impuestos).</p>
    <p>Especificar tipo de ingreso</p>
    <p>A. INGRESO MENSUAL NETO DEL DECLARANTE (Suma del I y II)</p>
    <p>B. INGRESO MENSUAL NETO DE LA PAREJA Y/O DEPENDIENTES ECON&Oacute;MICOS (Despu&eacute;s de
        impuestos). </p>
    <p>C. TOTAL DE INGRESOS MENSUALES NETOS PERCIBIDOS POR EL DECLARANTE, PAREJA Y/O DEPENDIENTES
        ECON&Oacute;MICOS (Suma de A y B)</p>
    <p>Aclaraciones/Observaciones</p>
    <p><strong>¿Te desempe&ntilde;aste como servidor p&uacute;blico el a&ntilde;o
        inmediato anterior (INICIO Y CONCLUSI&Oacute;N).</strong></p>
    <p>¿Te desempe&ntilde;aste como servidor p&uacute;blico el a&ntilde;o
        inmediato
        anterior?</p>
    <p> Fecha de inicio</p>
    <p> Fecha de conclusi&oacute;n</p>
    <p>I. REMUNERACI&Oacute;N MENSUAL NETA DEL DECLARANTE POR SU CARGO P&Uacute;BLICO (POR CONCEPTO
        DE SUELDOS, HONORARIOS, COMPENSACIONES, BONOS Y OTRAS PRESTACIONES) (Cantidades netas despu&eacute;s
        de impuestos)</p>
    <p>II. OTROS INGRESOS DEL DECLARANTE (SUMA DEL II.1 AL II.5).</p>
    <p> II.1. Por actividad industrial, comercial y/o empresarial (Despu&eacute;s de
        impuestos).</p>
    <p> Nombre o raz&oacute;n social</p>
    <p> Tipo de negocio</p>
    <p> II.2. Por actividad financiera (rendimientos o ganancias):(Despu&eacute;s de impuestos).</p>
    <p> Tipo de instrumento que gener&oacute; el rendimiento o ganancia</p>
    <p> II.3. Por servicios profesionales, consejos, consultor&iacute;as y/o asesor&iacute;as (Despu&eacute;s
        de impuestos).</p>
    <p> Tipo de servicio prestado</p>
    <p> II.4. Por enajenaci&oacute;n de bienes (Despu&eacute;s de impuestos).</p>
    <p> Tipo de bien enajenado </p>
    <p> 1.5. Otros ingresos no considerados a los anteriores (Despu&eacute;s de impuestos).</p>
    <p> Especificar tipo de ingreso</p>
    <p>A. INGRESO NETO DEL DECLARANTE PERCIBIDOS DURANTE EL A&Ntilde;O INMEDIATO ANTERIOR (Suma del
        I y II)</p>
    <p>B. INGRESO NETO DE LA PAREJA Y/O DEPENDIENTES ECON&Oacute;MICOS (Despu&eacute;s de
        impuestos). </p>
    <p>C. TOTAL DE INGRESOS MENSUALES NETOS PERCIBIDOS POR EL DECLARANTE, PAREJA Y/O DEPENDIENTES
        ECON&Oacute;MICOS PERCIBIDOS DURANTE EL A&Ntilde;O INMEDIATO ANTERIOR (Suma de A y B)</p>
    <p>Aclaraciones/Observaciones</p>
    <p><strong>Bienes inmuebles</strong></p>
    <ul>
        <li>Tipo de inmueble</li>
        <li>Titular del inmueble</li>
        <li>Tipo de tercero</li>
        <li>Nombre o raz&oacute;n social del tercero</li>
        <li>RFC</li>
        <li>Porcentaje de propiedad del declarante conforme a escrituraci&oacute;n o contrato</li>
        <li>Superficie del terreno</li>
        <li>Superficie de construcci&oacute;n</li>
        <li>Forma de adquisici&oacute;n</li>
        <li>Forma de pago</li>
        <li>Tipo de transmisor de la propiedad</li>
        <li>Nombre del transmisor</li>
        <li>RFC</li>
        <li>Relaci&oacute;n del transmisor de la propiedad con el titular</li>
        <li>Valor de adquisici&oacute;n</li>
        <li>El valor en conforme a</li>
        <li>Tipo de Moneda</li>
        <li>Fecha de adquisici&oacute;n del inmueble</li>
        <li>Datos del registro p&uacute;blico de la propiedad, folio real u otro dato que permita su
            identificaci&oacute;n:
        </li>
        <li>Ubicaci&oacute;n del inmueble</li>
        <li>Calle</li>
        <li>N&uacute;mero exterior</li>
        <li>N&uacute;mero interior/Piso</li>
        <li>Colonia/Localidad</li>
        <li>Entidad federativa</li>
        <li>Municipio/Alcald&iacute;a</li>
        <li>C&oacute;digo Postal</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Vehículos</strong></p>
    <ul>
        <li>Tipo de veh&iacute;culo</li>
        <li>Titular del veh&iacute;culo</li>
        <li>Relaci&oacute;n del transmisor de la propiedad con el titular</li>
        <li>Marca</li>
        <li>Modelo- A&ntilde;o</li>
        <li>N&uacute;mero de serie o registro</li>
        <li>&iquest;D&oacute;nde se encuentra registrado?</li>
        <li>Entidad Federativa/Pa&iacute;s</li>
        <li>Forma de Adquisici&oacute;n</li>
        <li>Forma de pago</li>
        <li>Valor de adquisici&oacute;n del veh&iacute;culo</li>
        <li>Tipo de moneda</li>
        <li>Fecha de adquisici&oacute;n del veh&iacute;culo</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Bienes muebles</strong></p>
    <ul>
        <li>Titular del bien</li>
        <li>Tipo de bien</li>
        <li>Descripci&oacute;n del bien</li>
        <li>Transmisor de la propiedad</li>
        <li>Nombre, denominaci&oacute;n o raz&oacute;n social del transmisor</li>
        <li>RFC</li>
        <li>Relaci&oacute;n del transmisor del mueble con el titular</li>
        <li>Forma de adquisici&oacute;n</li>
        <li>Forma de pago</li>
        <li>Valor de adquisici&oacute;n del mueble</li>
        <li>Tipo de moneda</li>
        <li>Fecha de adquisici&oacute;n del mueble</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Inversiones, cuentas bancarias y otro tipo de valores/activos </strong></p>
    <ul>
        <li>Tipo de inversi&oacute;n/ activo</li>
        <li>Fondo de inversi&oacute;n</li>
        <li>Titular de la inversi&oacute;n, cuenta bancaria y otros tipos de valores</li>
        <li>&iquest;D&oacute;nde se localiza la inversi&oacute;n, cuenta bancaria y otro tipo de
            valores/activos?
        </li>
        <li>Instituci&oacute;n o raz&oacute;n social</li>
        <li>RFC / Pa&iacute;s d&oacute;nde se localiza</li>
        <li>N&uacute;mero de cuenta contrato o p&oacute;liza</li>
        <li>Tipo de moneda</li>
        <li>Saldo a la fecha de ingreso</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Adeudos / Pasivos</strong></p>
    <ul>
        <li>Titular del adeudo</li>
        <li>Tipo de adeudo</li>
        <li>Plazo en meses</li>
        <li>N&uacute;mero de cuenta o contrato</li>
        <li>Fecha de adquisici&oacute;n del adeudo/pasivo</li>
        <li>Monto original del adeudo/pasivo</li>
        <li>Tipo de moneda</li>
        <li>Saldo insoluto (a la fecha de ingreso)</li>
        <li>Otorgante del cr&eacute;dito</li>
        <li>Nombre, Instituci&oacute;n o raz&oacute;n social del otorgante</li>
        <li>RFC</li>
        <li>Codeudor</li>
        <li>Nombre del codeudor</li>
        <li>RFC del codeudor</li>
        <li>Localizaci&oacute;n del adeudo</li>
        <li>Entidad federativa/Pa&iacute;s</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Préstamo o comodato por terceros</strong></p>
    <ul>
        <li>Tipo de bien en pr&eacute;stamo</li>
        <li>Tipo de veh&iacute;culo</li>
        <li>Marca</li>
        <li>Modelo-A&ntilde;o</li>
        <li>N&uacute;mero de serie o registro</li>
        <li>&iquest;D&oacute;nde se encuentra registrado?</li>
        <li>Due&ntilde;o o titular</li>
        <li>Nombre del due&ntilde;o/titular</li>
        <li>RFC</li>
        <li>Relaci&oacute;n don el due&ntilde;o o e titular</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Declaración de intereses</strong></p>
    <p><strong>PARTICIPACI&Oacute;N ECON&Oacute;MICA O FINANCIERA EN EMPRESAS, SOCIEDADES
        Y ASOCIACIONES,
        DEL DECLARANTE, CONCUBINA, CONCUBINARIO, FAMILIARES CONSANGU&Iacute;NEOS HASTA EL CUARTO
        GRADO, POR AFINIDAD O CIVIL Y/O DEPENDIENTES ECON&Oacute;MICOS (HASTA LOS &Uacute;LTIMOS DOS
        A&Ntilde;OS)</strong></p>
    <ul>
        <li>Titular de la participaci&oacute;n</li>
        <li>Nombre de la empresa, sociedad, asociaci&oacute;n civil, organizaciones, consejos y
            consultor&iacute;as:
        </li>
        <li>RFC</li>
        <li>Porcentaje de participaci&oacute;n de acuerdo a escrituras, en el capital, partes
            sociales, servicios profesionales o de bienes muebles o inmuebles:
        </li>
        <li>Tipo de participaci&oacute;n</li>
        <li>Tipo de sociedad</li>
        <li>Especifique sociedad</li>
        <li>Modalidad de participaci&oacute;n</li>
        <li>&iquest;Recibe remuneraci&oacute;n por su participaci&oacute;n?</li>
        <li>Monto mensual neto</li>
        <li>Lugar donde se ubica</li>
        <li>Sector productivo al que pertenece</li>
        <li>Aclaraciones/Observaciones:  </li>
    </ul>
    <p><strong>¿Participa en la toma de decisiones de alguna de estas instituciones?
        (Hasta los
        últimos dos años)
    </strong></p>
    <ul>
        <li>Titular de la participaci&oacute;n</li>
        <li>Tipo de instituci&oacute;n</li>
        <li>Nombre de la Instituci&oacute;n</li>
        <li>RFC</li>
        <li>Puesto/Rol</li>
        <li>Fecha de inicio de la participaci&oacute;n</li>
        <li>&iquest;Recibe remuneraci&oacute;n por su participaci&oacute;n?</li>
        <li>Monto mensual neto</li>
        <li>Lugar donde se ubica</li>
        <li>Entidad federativa/Pa&iacute;s</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Apoyos o beneficios públicos (Hasta los dos últimos años)</strong></p>
    <ul>
        <li>Titular del apoyo o beneficio</li>
        <li>Nombre del programa</li>
        <li>Instituci&oacute;n que otorga el apoyo</li>
        <li>Nivel u orden de Gobierno</li>
        <li>Tipo de apoyo</li>
        <li>Forma de recepci&oacute;n del beneficio</li>
        <li>Especifique especie</li>
        <li>Tipo de moneda</li>
        <li>Monto mensual aproximado del beneficio</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Representación (Hasta los dos últimos años)</strong></p>
    <ul>
        <li>Titular de la representaci&oacute;n</li>
        <li>Tipo de representaci&oacute;n</li>
        <li>Fecha de inicio de la representaci&oacute;n</li>
        <li>Representante/Representado</li>
        <li>Nombre o raz&oacute;n social del representante o representado</li>
        <li>RFC</li>
        <li>&iquest;Recibe remuneraci&oacute;n por su representaci&oacute;n?</li>
        <li>Monto mensual neto de su representaci&oacute;n</li>
        <li>Sector productivo al que pertenece</li>
        <li>Lugar donde se ubica</li>
        <li>Entidad federativa/Pa&iacute;s donde se localiza</li>
        <li>Aclaraciones/Observaciones:  </li>
    </ul>
    <p><strong>Clientes principales</strong></p>
    <ul>
        <li>&iquest;Realiza alguna actividad lucrativa independiente al empleo, cargo o comisi&oacute;n?</li>
        <li>Titular de la actividad lucrativa</li>
        <li>Nombre de la empresa o del ser vicio que proporciona</li>
        <li>RFC</li>
        <li>Tipo de cliente principal</li>
        <li>Nombre o Raz&oacute;n social del cliente principal</li>
        <li>RFC</li>
        <li>Sector productivo al que pertenece</li>
        <li>Monto aproximado del beneficio o ganancia mensual que obtiene del cliente principal:
        </li>
        <li>Lugar donde se ubica</li>
        <li>Entidad federativa/Pa&iacute;s donde se localiza</li>
        <li>Aclaraciones/Observaciones:  </li>
    </ul>
    <p><strong>Bebeficios privados (Hasta los dos últimos años)</strong></p>
    <ul>
        <li>Tipo de beneficio</li>
        <li>Beneficiario</li>
        <li>Sector productivo al que pertenece</li>
        <li>Otorgante</li>
        <li>Nombre o raz&oacute;n social del otorgante</li>
        <li>RFC</li>
        <li>Forma de recepci&oacute;n del beneficio</li>
        <li>Tipo de moneda</li>
        <li>Especifique el beneficio</li>
        <li>Monto mensual aproximado del beneficio</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Fideicomisos (Hasta los dos últimos años)</strong></p>
    <ul>
        <li>Titular de la participaci&oacute;n</li>
        <li>Tipo de fideicomiso</li>
        <li>Tipo de participaci&oacute;n</li>
        <li>Tipo de persona del fideicomiso</li>
        <li>Nombre o Raz&oacute;n social de la persona</li>
        <li>RFC</li>
        <li>Fideicomitente</li>
        <li>Nombre o Raz&oacute;n social del fideicomitente</li>
        <li>RFC</li>
        <li>Fiduciario</li>
        <li>Nombre o Raz&oacute;n social del fiduciario</li>
        <li>RFC</li>
        <li>Sector productivo al que pertenece</li>
        <li>&iquest;D&oacute;nde se localiza el fideicomiso?</li>
        <li>Entidad federativa/Pa&iacute;s</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Donativos</strong></p>
    <ul>
        <li>Tipos de Donativos</li>
        <li>Titular que los realiz&oacute;:  </li>
        <li>Forma de recepci&oacute;n del donativo</li>
        <li>Especifique el donativo</li>
        <li>Monto aproximado del donativo</li>
        <li>Tipo de Moneda</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Intereses personales</strong></p>
    <ul>
        <li>Nombre (s)</li>
        <li>Primer apellido</li>
        <li>Segundo apellido</li>
        <li>Fecha de nacimiento</li>
        <li>RFC</li>
        <li>Parentesco o relaci&oacute;n con el declarante</li>
        <li>&iquest;Es ciudadano extranjero?</li>
        <li>CURP</li>
        <li>Actividad laboral</li>
        <li>Nivel/Orden de Gobierno</li>
        <li>&Aacute;mbito p&uacute;blico</li>
        <li>Nombre del Ente p&uacute;blico</li>
        <li>&Aacute;rea de adscripci&oacute;n</li>
        <li>Empleo, Cargo o Comisi&oacute;n</li>
        <li>Especifique funci&oacute;n principal</li>
        <li>Fecha de ingreso al empleo</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Participaciones</strong></p>
    <ul>
        <li>Nombre (s)</li>
        <li>Primer apellido</li>
        <li>Segundo apellido</li>
        <li>Fecha de nacimiento</li>
        <li>RFC</li>
        <li>Participaciones econ&oacute;micas</li>
        <li>Instituci&oacute;n en la que participa</li>
        <li>Naturaleza del v&iacute;nculo</li>
        <li>Frecuencia anual</li>
        <li>Tipo de persona jur&iacute;dica colectiva</li>
        <li>Tipo de colaboraci&oacute;n</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>Viajes</strong></p>
    <ul>
        <li>Nombre del beneficiario del viaje</li>
        <li>Primer apellido</li>
        <li>Segundo apellido</li>
        <li>Fecha de nacimiento</li>
        <li>RFC</li>
        <li>Relaci&oacute;n con el declarante o el declarante</li>
        <li>Tipo de tercero</li>
        <li>Nombre o raz&oacute;n social del tercero</li>
        <li>RFC</li>
        <li>&Aacute;mbito al que pertenece el tercero</li>
        <li>Nivel/Orden del gobierno</li>
        <li>Nombre del Ente p&uacute;blico</li>
        <li>Nombre de adscripci&oacute;n</li>
        <li>Empleo, cargo o comisi&oacute;n</li>
        <li>Lugar del viaje</li>
        <li>Motivo del viaje</li>
        <li>Monto del viaje</li>
        <li>Tipo de moneda</li>
        <li>Aclaraciones/Observaciones</li>
    </ul>
    <p><strong>V. El car&aacute;cter obligatorio o facultativo de la entrega de los datos
            personales.</strong></p>
    <p>De conformidad con los art&iacute;culos 33 y 50, fracci&oacute;n IV de la Ley de
        Responsabilidades Administrativas del Estado de M&eacute;xico y Municipios, la presentaci&oacute;n
        de las declaraciones de situaci&oacute;n patrimonial y de intereses es obligatoria para
        todos los servidores p&uacute;blicos municipales y estatales, incluyendo a los del Poder
        Legislativo del Estado Libre y Soberano de M&eacute;xico.</p>
    <p>Asimismo, deber&aacute;n presentar su declaraci&oacute;n fiscal anual, en los t&eacute;rminos
        que disponga la legislaci&oacute;n de la materia.</p>
    <p><strong>VI. Las consecuencias de la negativa a suministrarlos.</strong></p>
    <p>De conformidad con el art&iacute;culo 50, fracci&oacute;n IV de la Ley de Responsabilidades
        Administrativas del Estado de M&eacute;xico y Municipios, la omisi&oacute;n de presentar en
        tiempo y forma la declaraci&oacute;n de situaci&oacute;n patrimonial y la de intereses,
        constituye una falta administrativa no grave; en este sentido, de conformidad con el art&iacute;culo
        79 de dicho ordenamiento, la Contralor&iacute;a del Poder Legislativo podr&aacute; imponer
        las sanciones administrativas siguientes</p>
    <p>I. Amonestaci&oacute;n p&uacute;blica o privada.</p>
    <p>II. Suspensi&oacute;n del empleo, cargo o comisi&oacute;n, sin goce de sueldo por un periodo
        no menor de un d&iacute;a ni mayor a treinta d&iacute;as naturales.</p>
    <p>III. Destituci&oacute;n de su empleo, cargo o comisi&oacute;n.</p>
    <p>IV. Inhabilitaci&oacute;n temporal para desempe&ntilde;ar empleos, cargos o comisiones en el
        servicio p&uacute;blico y para participar en adquisiciones, arrendamientos, servicios u
        obras p&uacute;blicas, por un per&iacute;odo no menor de tres meses ni mayor de un a&ntilde;o.</p>
    <p>La Contralor&iacute;a del Poder Legislativo podr&aacute; imponer una o m&aacute;s de las
        sanciones administrativas se&ntilde;aladas, siempre y cuando sean compatibles entre ellas y
        de acuerdo a la trascendencia de la falta administrativa no grave.</p>
    <p><strong>VII. Las finalidades del tratamiento para los cuales se obtienen los datos
            personales, distinguiendo aquellas que requieran el consentimiento de la o el
            titular.</strong>
    </p>
    <p>Los datos personales recabados, tienen la siguiente finalidad</p>
    <p>Permitir verificar la evoluci&oacute;n de su situaci&oacute;n patrimonial, incluyendo la de
        su pareja, c&oacute;nyuge, concubina o concubinario y dependientes econ&oacute;micos hasta
        el segundo y cuarto grado consangu&iacute;neos, por afinidad hasta el segundo y cuarto grado
        y civil, seg&uacute;n corresponda, a efecto de que sean congruentes con respecto a sus
        ingresos l&iacute;citos, as&iacute; como determinar el conjunto de sus intereses y estar en
        posibilidad de delimitar cuando estos entran en conflicto con su funci&oacute;n.</p>
    <p><strong>VIII. Cuando se realicen transferencias de datos personales se
            informar&aacute;:</strong></p>
    <p>Se comparte informaci&oacute;n con la Secretar&iacute;a Ejecutiva del Sistema Anticorrupci&oacute;n
        del Estado de M&eacute;xico, derivado de la Ley General del Sistema Nacional Anticorrupci&oacute;n
        que establece la creaci&oacute;n de la Plataforma Digital Nacional y de la Ley del Sistema
        Anticorrupci&oacute;n del Estado de M&eacute;xico y Municipios del que surge el decreto para
        la construcci&oacute;n de la Plataforma Estatal Digital, que ser&aacute; el mecanismo que
        integrar&aacute; y conectar&aacute; datos e informaci&oacute;n generada por diversos
        sistemas electr&oacute;nicos existentes en un mismo lugar para prevenir, sancionar y alertar
        sobre posibles actos de corrupci&oacute;n.</p>
    <p>Asimismo, se informa que de acuerdo al art&iacute;culo 21, fracci&oacute;n II de la Ley de
        Protecci&oacute;n de Datos Personales en Posesi&oacute;n de Sujetos Obligados del Estado de
        M&eacute;xico y Municipios, el Poder Legislativo del Estado de M&eacute;xico no estar&aacute;
        obligado a recabar el consentimiento del titular para el tratamiento de los datos
        personales, en caso de tr&aacute;nsferencias que se realicen entre responsables, sean sobre
        datos personales que se utilicen para el ejercicio de facultades propias, compatibles o an&aacute;logas
        con la finalidad que motiv&oacute; su tratamiento.</p>
    <p><strong>IX. Mecanismos y medios estar&aacute;n disponibles para el uso previo al tratamiento
            de los datos personales, para que el titular, pueda manifestar su negativa para la
            finalidad y transferencia que requieran el consentimiento del titular.</strong></p>
    <p>Dado que por disposici&oacute;n legal est&aacute;n obligados a presentar las declaraciones de
        situaci&oacute;n patrimonial y de intereses, bajo protesta de decir verdad, todos los
        servidores p&uacute;blicos estatales y municipales, en los t&eacute;rminos previstos en la
        Ley de Responsabilidades Administrativas del Estado de M&eacute;xico y Municipios, y que
        deber&aacute;n presentar su declaraci&oacute;n fiscal anual, en los t&eacute;rminos que
        disponga la legislaci&oacute;n de la materia, no existen mecanismos y medios, previo al
        tratamiento de datos personales para que el titular pueda manifestar su negativa para la
        finalidad y transferencia.</p>
    <p>No obstante, el titular podr&aacute; ejercer en todo momento los derechos de Acceso,
        Rectificaci&oacute;n, Cancelaci&oacute;n y Oposici&oacute;n de datos personales ante el
        responsable o directamente ante la Unidad de Informaci&oacute;n del Poder Legislativo.</p>
    <p><strong>X. Mecanismos, medios y procedimientos disponibles para ejercer los derechos ARCO,
            indicando la direcci&oacute;n electr&oacute;nica del sistema para presentar sus
            solicitudes.</strong></p>
    <p>Los derechos de acceso, rectificaci&oacute;n, cancelaci&oacute;n y oposici&oacute;n se
        conocen como derechos ARCO. </p>
    <p>Los derechos ARCO son independientes. El ejercicio de cualquiera de ellos no es requisito
        previo ni impide el ejercicio de otro. </p>
    <p>La procedencia de estos derechos, en su caso, se har&aacute; efectiva una vez que el titular
        o su representante legal acrediten su identidad o representaci&oacute;n, respectivamente.
    </p>
    <p>En ning&uacute;n caso el acceso a los datos personales de un titular podr&aacute; afectar los
        derechos y libertades de otros.</p>
    <p>El ejercicio de cualquiera de los derechos ARCO, forma parte de las garant&iacute;as
        primarias del derecho a la protecci&oacute;n de datos personales.</p>
    <p><strong>Derecho de acceso.El titular tiene derecho a acceder, solicitar y ser informado sobre
        sus datos personales en posesi&oacute;n de los sujetos obligados, as&iacute; como la
        informaci&oacute;n relacionada con las condiciones y generalidades de su tratamiento, tales
        como el origen de los datos, las condiciones del tratamiento del cual sean objeto, las
        cesiones realizadas o que se pretendan realizar, as&iacute; como tener acceso al aviso de
        privacidad al que est&aacute; sujeto el tratamiento y a cualquier otra generalidad del
        tratamiento, en los t&eacute;rminos previstos en la Ley.</strong></p>
    <p><strong>Derecho de rectificaci&oacute;n. El titular tendr&aacute; derecho a solicitar la
        rectificaci&oacute;n de sus datos personales cuando sean inexactos, incompletos,
        desactualizados, inadecuados o excesivos.</strong></p>
    <p><strong>Derecho de cancelaci&oacute;n. El titular tendr&aacute; derecho a solicitar la
        cancelaci&oacute;n de sus datos personales de los archivos, registros, expedientes y
        sistemas del responsable a fin de que los mismos ya no est&eacute;n en su posesi&oacute;n y
        dejen de ser tratados por este &uacute;ltimo.</strong></p>
    <p>El responsable no estar&aacute; obligado a cancelar los datos personales cuando</p>
    <p>I. Deban ser tratados por disposici&oacute;n legal.</p>
    <p>II. Se refieran a las partes de un contrato y sean necesarios para su desarrollo y
        cumplimiento.</p>
    <p>III. Obstaculicen actuaciones judiciales o administrativas, la investigaci&oacute;n y
        persecuci&oacute;n de delitos o la actualizaci&oacute;n de sanciones administrativas,
        afecten la seguridad o salud p&uacute;blica, disposiciones de orden p&uacute;blico, o
        derechos de terceros.</p>
    <p>IV. Sean necesarios para proteger los intereses jur&iacute;dicamente tutelados del
        titular o de un tercero.</p>
    <p>V. Sean necesarios para realizar una acci&oacute;n en funci&oacute;n del inter&eacute;s
        p&uacute;blico.</p>
    <p>VI. Se requieran para cumplir con una obligaci&oacute;n legalmente adquirida por el
        titular.</p>
    <p><strong>Derecho de oposici&oacute;n. El titular tendr&aacute; derecho en todo momento y por
        razones leg&iacute;timas a oponerse al tratamiento de sus datos personales, para una o
        varias finalidades o exigir que cese el mismo, en los supuestos siguientes</strong></p>
    <p>I. Cuando los datos se hubiesen recabado sin su consentimiento y &eacute;ste resultara
        exigible en t&eacute;rminos de la Ley de Protecci&oacute;n de Datos Personales en Posesi&oacute;n
        de Sujetos Obligados del Estado de M&eacute;xico y Municipios y dem&aacute;s disposiciones
        aplicables.</p>
    <p>II. Aun siendo l&iacute;cito el tratamiento, el mismo debe cesar para evitar que su
        persistencia cause un da&ntilde;o o perjuicio al titular. </p>
    <p>III. Sus datos personales sean objeto de un tratamiento automatizado, el cual le produzca
        efectos jur&iacute;dicos no deseados o afecte de manera significativa sus intereses,
        derechos o libertades y est&eacute;n destinados a evaluar, sin intervenci&oacute;n humana,
        determinados aspectos personales del mismo o analizar o predecir, en particular, su
        rendimiento profesional, situaci&oacute;n econ&oacute;mica, estado de salud, preferencias
        sexuales, fiabilidad o comportamiento.</p>
    <p>IV. Cuando el titular identifique que se han asociado datos personales o se le ha
        identificado con un registro del cual no sea titular o se le incluya dentro de un sistema de
        datos personales en el cual no tenga correspondencia.</p>
    <p>V. Cuando existan motivos fundados para ello y la Ley no disponga lo contrario.</p>
    <p>Dichos derechos se podr&aacute;n ejercer indistintamente a trav&eacute;s del Sistema de
        Acceso, Rectificaci&oacute;n, Cancelaci&oacute;n y Oposici&oacute;n de Datos Personales del
        Estado de M&eacute;xico (Sarcoem,<a href="http://www.sarcoem.org.mx"> www.sarcoem.org.mx </a>
        y/o<a href="http://www.plataformadetransparencia.org.mx"> www.plataformadetransparencia.org.mx</a>)
        o en la forma que m&aacute;s le convenga al titular, ya sea de manera escrita o verbal,
        directamente o a trav&eacute;s de apoderado o representante legal, por correo certificado o
        servicio de mensajer&iacute;a, ante la Unidad de Informaci&oacute;n del Poder Legislativo o
        directamente en elDepartamento de Registro Patrimonial.</p>
    <p><strong>XI. La indicaci&oacute;n por la cual la o el titular podr&aacute;n revocar el
            consentimiento para el tratamiento de sus datos, detallando el procedimiento a seguir
            para tal efecto.</strong></p>
    <p>Dado que por disposici&oacute;n legal est&aacute;n obligados a presentar las declaraciones de
        situaci&oacute;n patrimonial y de intereses, bajo protesta de decir verdad, todos los
        servidores p&uacute;blicos estatales y municipales, en los t&eacute;rminos previstos en la
        Ley de Responsabilidades Administrativas del Estado de M&eacute;xico y Municipios, y que
        deber&aacute;n presentar su declaraci&oacute;n fiscal anual, en los t&eacute;rminos que
        disponga la legislaci&oacute;n de la materia, los titulares de los datos personales no podr&aacute;n
        revocar su consentimiento para el tratamiento de los mismos.</p>
    <p><strong>XII. Cuando aplique, las opciones y medios que el responsable ofrezca a las o los
            titulares para limitar el uso o divulgaci&oacute;n, o la portabilidad de datos.</strong>
    </p>
    <p>Dado que por disposici&oacute;n legal est&aacute;n obligados a presentar las declaraciones de
        situaci&oacute;n patrimonial y de intereses, bajo protesta de decir verdad, todos los
        servidores p&uacute;blicos estatales y municipales, en los t&eacute;rminos previstos en la
        Ley de Responsabilidades Administrativas del Estado de M&eacute;xico y Municipios, y que
        deber&aacute;n presentar su declaraci&oacute;n fiscal anual, en los t&eacute;rminos que
        disponga la legislaci&oacute;n de la materia, los titulares de los datos personales no podr&aacute;n
        limitar el uso o divulgaci&oacute;n de los datos personales.</p>
    <p><strong>XIII. Los medios a trav&eacute;s de los cuales el responsable comunicar&aacute; a los
            titulares los cambios al aviso de privacidad.</strong></p>
    <p>El presente Aviso de Privacidad puede sufrir modificaciones, cambios o actualizaciones
        derivadas de nuevos requerimientos legales o de nuevas necesidades administrativas o de otra
        &iacute;ndole. Cualquier modificaci&oacute;n que sufra el presente documento, deber&aacute;
        ser reportada en el apartado identificado como &quot;Control de Cambios&quot;, recuadro que
        aparece en la parte final del documento para otorgar mayor certeza.</p>
    <p>Sin embargo, en caso de que sea de su inter&eacute;s identificar el tratamiento vigente a sus
        datos personales o ejercer alg&uacute;n derecho ARCO, se le invita a consultar el aviso de
        privacidad vigente en la p&aacute;gina de internet de la Contralor&iacute;a del Poder
        Legislativo, en la direcci&oacute;n<a
            href="http://contraloriadelpoderlegislativo.gob.mx/"> http://contraloriadelpoderlegislativo.gob.mx/</a>
        en el apartado de Aviso de Privacidad, donde podr&aacute; consultar e imprimir el presente
        documento; o en su caso podr&aacute; acudir directamente ante esta dependencia.</p>
    <p><strong>XIV. El cargo y domicilio del encargado indicando su nombre o el medio por el cual se
            pueda conocer su identidad.</strong></p>
    <p>Por la naturaleza de los datos personales que son recabados y tratados por esta dependencia,
        no se cuenta con la figura de encargado para el manejo de los mismos, toda vez que son
        administrados directamente por la Unidad de Informaci&oacute;n.</p>
    <p><strong>XV. El domicilio del responsable, y en su caso, cargo y domicilio del encargado,
            indicando su nombre o el medio por el cual se puede conocer su identidad.</strong></p>
    <ul>
        <li>AV. INDEPENDENCIA ORIENTE NO. 102, PRIMER PISO, COLONIA CENTRO, C.P. 50000, TOLUCA, M&Eacute;XICO.</li>
    </ul>
    <p><strong>XVI. El fundamento legal que faculta al responsable para llevar a cabo el
            tratamiento.</strong></p>
    <ul>
        <li>Art&iacute;culo 108, &uacute;ltimo p&aacute;rrafo de la Constituci&oacute;n Pol&iacute;tica
            de los Estados Unidos Mexicanos.
        </li>
        <li>Art&iacute;culo 130, primer p&aacute;rrafo de la Constituci&oacute;n Pol&iacute;tica del
            Estado Libre y Soberano de M&eacute;xico.
        </li>
        <li>Art&iacute;culos 49 fracci&oacute;n I, 51, primer p&aacute;rrafo y transitorio NOVENO, p&aacute;rrafo
            cuarto de la Ley del Sistema Anticorrupci&oacute;n del Estado de M&eacute;xico y
            Municipios.
        </li>
        <li>Art&iacute;culos 2, fracci&oacute;n VI, 3 fracci&oacute;n VIII, 27, 28, 29, 30, 31, 32,
            33, 34, 35, 36, 37, 38, 39, 44, 45, 46 y transitorio NOVENO, p&aacute;rrafo cuarto de la
            Ley de Responsabilidades Administrativas del Estado de M&eacute;xico y Municipios.
        </li>
        <li>Acuerdo para la entrada en vigor del Sistema Declara Legis Net.</li>
        <li>Lineamientos de funcionamiento del Sistema Declara Legis Net.</li>
        <li>Manual de Organizaci&oacute;n de la Contralor&iacute;a.</li>
        <li>Art&iacute;culo 12 fracci&oacute;n VI del Reglamento Interno de la Contralor&iacute;a
            del Poder Legislativo del Estado de M&eacute;xico.
        </li>
        <li>Manual de Procedimientos del Departamento de Registro Patrimonial.</li>
    </ul>
    <p><strong>XVII. El procedimiento para que se ejerza el derecho a la portabilidad.</strong></p>
    <p>El titular de los datos personales podr&aacute; ejercer el derecho a la portabilidad de sus
        datos, mediante solicitud expresa y por escrito, presentada ante la Contralor&iacute;a del
        Poder Legislativo.</p>
    <p><strong>XVIII. El domicilio de la Unidad de Transparencia.</strong></p>
    <ul>
        <li>La Unidad de Informaci&oacute;n del Poder Legislativo, est&aacute; ubicada en Av.
            Independencia Oriente N&uacute;mero 102; Colonia, Centro; Toluca de Lerdo; Planta baja;
            C.P. 50000.
        </li>
    </ul>
    <p><strong>XIX. Datos de contacto del Instituto, incluidos domicilio, direcci&oacute;n del
            portal informativo, correo electr&oacute;nico y Centro de Atenci&oacute;n Telef&oacute;nica,
            para que el titular pueda recibir asesor&iacute;a o presentar denuncias por violaciones
            a las disposiciones de la Ley.</strong></p>
    <p>Datos de contacto del Instituto de Transparencia, Acceso a la Informaci&oacute;n P&uacute;blica
        y Protecci&oacute;n de Datos Personales del Estado de M&eacute;xico y Municipios
        (Infoem)</p>
    <ul>
        <li>Domicilio: Calle Pino Su&aacute;rez S/N, actualmente carretera Toluca-Ixtapan No. 111,
            Col. La Michoacana, Metepec, Estado de M&eacute;xico, C.P. 52166.
        </li>
        <li>Direcci&oacute;n del Portal Informativo:<a href="http://www.infoem.org.mx"> http://www.infoem.org.mx</a>
        </li>
        <li>Correo Electr&oacute;nico del Centro de Atenci&oacute;n Telef&oacute;nica:<a
                href="mailto:cat@infoem.org.mx"> cat@infoem.org.mx</a>
        </li>
        <li>Tel&eacute;fono del Centro de Atenci&oacute;n Telef&oacute;nica:8008210441.</li>
    </ul>
    <p>Finalmente, en caso de que requiera asesor&iacute;a u orientaci&oacute;n en materia de
        protecci&oacute;n de datos personales o sobre los derechos previstos por la Ley de Protecci&oacute;n
        de Datos Personales en Posesi&oacute;n de Sujetos Obligados del Estado de M&eacute;xico y
        Municipios, se le sugiere dirigirse a la Direcci&oacute;n de Protecci&oacute;n de Datos
        Personales del Infoem, a trav&eacute;s del tel&eacute;fono, (722) 2261980, extensiones 801 a
        809 o enviar correo electr&oacute;nico a la direcci&oacute;n <strong>datospersonales@infoem.org.mx</strong>.
    </p>
    <p><strong>Control de cambios</strong></p>
    <div>
        <table>
            <tbody>
            <tr>
                <td>
                    <p><strong>N&uacute;mero de revisi&oacute;n</strong></p>
                </td>
                <td>
                    <p><strong>P&aacute;ginas modificadas</strong></p>
                </td>
                <td>
                    <p><strong>Descripci&oacute;n del cambio</strong></p>
                </td>
                <td>
                    <p><strong>Fecha</strong></p>
                </td>
            </tr>
            <tr>
                <td>
                    <p>1</p>
                </td>
                <td>
                    <p>Todas</p>
                </td>
                <td>
                    <p>Documento inicial</p>
                </td>
                <td>
                    <p>29/04/2021</p>
                </td>
            </tr>
            </tbody>
        </table>
    </div>
    <p><strong>Elabor&oacute;</strong></p>
    <p><strong>Mtra. Karla Gonz&aacute;lez Pi&ntilde;a</strong></p>
    <p>Jefa del Departamento de Registro Patrimonial de la Contralor&iacute;a del Poder
        Legislativo.</p>
<table>
        <tbody>
        <tr>
            <td>
                <p><strong>Vo. Bo.</strong></p>
                <p><strong>Jes&uacute;s Felipe Borja Coronel</strong></p>
                <p>Titular de la Unidad de Informaci&oacute;n y Presidente del Comit&eacute; de
                    Transparencia</p>
            </td>
            <td>
                <p><strong>Vo. Bo.</strong></p>
                <p><strong>Juan Jos&eacute; Hern&aacute;ndez Vences</strong></p>
                <p>Contralor del Poder Legislativo</p>
                <p>e Integrante del Comit&eacute; de Transparencia</p>
            </td>
            <td>
                <p><strong>Vo. Bo.</strong></p>
                <p><strong>Margarita Iliana Trevi&ntilde;o Ben&iacute;tez</strong></p>
                <p>Titular del Archivo General del Poder Legislativo, Responsable del &Aacute;rea
                    Coordinadora de Archivos e Integrante del Comit&eacute; de Transparencia</p>
            </td>
        </tr>
        </tbody>
    </table>
`;

/** Texto completo del aviso de privacidad, con el formato de los modales del sistema. */
@Component({
  selector: 'app-aviso-privacidad',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // El HTML entra por innerHTML (sin atributos de encapsulación): estilos sin encapsular.
  encapsulation: ViewEncapsulation.None,
  template: `<div class="aviso-privacidad" [innerHTML]="html"></div>`,
  styles: `
    .aviso-privacidad {
      color: var(--ink);
      font-size: 0.84rem;
      line-height: 1.55;
      text-align: justify;
    }
    .aviso-privacidad p {
      margin: 0 0 0.7rem;
    }
    .aviso-privacidad ul {
      margin: 0 0 0.8rem;
      padding-left: 1.3rem;
    }
    .aviso-privacidad li p {
      margin: 0;
    }
    .aviso-privacidad a {
      color: var(--accent-text);
      overflow-wrap: anywhere;
    }
    .aviso-privacidad > div:first-child {
      text-align: center;
      font-size: 0.95rem;
    }
    .aviso-privacidad table {
      margin: 0.5rem auto 1rem;
      text-align: center;
      border-collapse: collapse;
    }
    .aviso-privacidad td {
      padding: 0.35rem 0.6rem;
      border: 1px solid var(--border-strong);
      vertical-align: top;
    }
    .aviso-privacidad td p {
      margin: 0 0 0.3rem;
    }
  `,
})
export class AvisoPrivacidad {
  protected readonly html = AVISO_PRIVACIDAD_HTML;
}
