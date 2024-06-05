'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add isScreeningRequired column
    await queryInterface.addColumn('Requisitions', 'isScreeningRequired', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove isScreeningRequired
    await queryInterface.removeColumn('Requisitions', 'isScreeningRequired');
  },
};
